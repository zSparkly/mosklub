import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  mkdir,
  stat,
  writeFile,
} from "node:fs/promises";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";

import type { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import {
  Server,
  type Socket,
} from "socket.io";

import type { Verify } from "./auth";
import { Hub } from "./hub";
import { ReconnectGrace } from "./reconnect-grace";
import { RequestLimiter } from "@/lib/request-limiter";

export const MAX_UPLOAD =
  5 * 1024 * 1024;

const FILE =
  /^[0-9a-f-]{36}\.webp$/;

const send = (
  res: ServerResponse,
  status: number,
  body: unknown,
) => {
  res.writeHead(status, {
    "content-type":
      "application/json",
  });

  res.end(
    JSON.stringify(body),
  );
};

/**
 * Lê até `max` bytes.
 *
 * Acima disso drena sem guardar
 * e devolve null.
 */
async function readBody(
  req: IncomingMessage,
  max: number,
) {
  const chunks: Buffer[] =
    [];

  let size = 0;

  for await (
    const chunk
    of req as AsyncIterable<Buffer>
  ) {
    size += chunk.length;

    if (size <= max) {
      chunks.push(chunk);
    }
  }

  return size > max
    ? null
    : Buffer.concat(
        chunks,
      );
}

/**
 * Handler de socket nunca derruba
 * o processo: erro vira log.
 */
const safe =
  <A extends unknown[]>(
    fn: (...args: A) => unknown,
  ) =>
  (...args: A) =>
    void Promise.resolve()
      .then(() =>
        fn(...args),
      )
      .catch((error) =>
        console.error(
          "[game] socket",
          error,
        ),
      );

export function createGameServer(
  o: {
    db: PrismaClient;
    verify: Verify;
    uploadDir: string;
    corsOrigin?: string;
    lockMs?: number;
    now?: () => number;
  },
) {
  const now =
    o.now ?? Date.now;
  const reconnectGrace = new ReconnectGrace();
  const packets = new RequestLimiter(120);
  const uploads = new RequestLimiter(10);

  /**
   * `io` é declarado mais abaixo.
   *
   * O callback só será executado
   * depois que o servidor já tiver
   * sido inicializado.
   */
  const hub = new Hub(
    o.db,
    (
      pid,
      event,
      payload,
    ) => {
      io.to(`p:${pid}`).emit(
        event,
        payload,
      );
    },
    o.lockMs,
  );

  async function upload(
    req: IncomingMessage,
    res: ServerResponse,
  ) {
    const pid =
      await o.verify(
        (
          req.headers
            .authorization ?? ""
        ).replace(
          /^Bearer /,
          "",
        ),
      );

    if (!pid) {
      return send(
        res,
        401,
        {
          error:
            "unauthorized",
        },
      );
    }

    if (!uploads.allow(pid)) {
      res.setHeader("Retry-After", "60");
      return send(res, 429, {error: "rate_limited"});
    }

    if (
      !hub.canUpload(
        pid,
        now(),
      )
    ) {
      return send(
        res,
        409,
        {
          error:
            "not_allowed",
        },
      );
    }

    const body =
      await readBody(
        req,
        MAX_UPLOAD,
      );

    if (!body) {
      return send(
        res,
        413,
        {
          error:
            "too_large",
        },
      );
    }

    let webp: Buffer;

    try {
      webp =
        await sharp(body, {
          limitInputPixels:
            25_000_000,
        })
          .rotate()
          .resize(
            1600,
            1600,
            {
              fit: "inside",
              withoutEnlargement:
                true,
            },
          )
          .webp({
            quality: 80,
          })
          .toBuffer();
    } catch {
      return send(
        res,
        415,
        {
          error:
            "not_image",
        },
      );
    }

    const key =
      `${randomUUID()}.webp`;

    await mkdir(
      o.uploadDir,
      {
        recursive: true,
      },
    );

    await writeFile(
      join(
        o.uploadDir,
        key,
      ),
      webp,
    );

    hub.evidence(
      pid,
      now(),
      key,
    );

    send(
      res,
      201,
      {
        key,
      },
    );
  }

  async function route(
    req: IncomingMessage,
    res: ServerResponse,
  ) {
    const path =
      new URL(
        req.url ?? "/",
        "http://x",
      ).pathname;

    if (
      req.method === "GET" &&
      path ===
        "/rt/health"
    ) {
      return send(
        res,
        200,
        {
          ok: true,
        },
      );
    }

    if (
      req.method ===
        "POST" &&
      path ===
        "/rt/evidence"
    ) {
      return upload(
        req,
        res,
      );
    }

    const file =
      path.startsWith(
        "/rt/evidence/",
      )
        ? path.slice(
            "/rt/evidence/"
              .length,
          )
        : "";

    if (
      req.method === "GET" &&
      FILE.test(file)
    ) {
      const full =
        join(
          o.uploadDir,
          file,
        );

      const exists =
        await stat(
          full,
        ).catch(
          () => null,
        );

      if (!exists) {
        return send(
          res,
          404,
          {
            error:
              "not_found",
          },
        );
      }

      res.writeHead(
        200,
        {
          "content-type":
            "image/webp",

          "cache-control":
            "public, max-age=86400, immutable",
        },
      );

      return pipeline(
        createReadStream(
          full,
        ),
        res,
      ).catch(() =>
        res.destroy(),
      );
    }

    send(
      res,
      404,
      {
        error:
          "not_found",
      },
    );
  }

  const http =
    createServer(
      (
        req,
        res,
      ) => {
        route(
          req,
          res,
        ).catch(
          (error) => {
            console.error(
              "[game] http",
              error,
            );

            if (
              !res.headersSent
            ) {
              send(
                res,
                500,
                {
                  error:
                    "internal",
                },
              );
            }
          },
        );
      },
    );

  const io =
    new Server(
      http,
      {
        path:
          "/rt/socket.io",
        maxHttpBufferSize: 16 * 1024,
        allowRequest: (req, done) => done(null, !o.corsOrigin || !req.headers.origin || req.headers.origin === o.corsOrigin),

        cors:
          o.corsOrigin
            ? {
                origin:
                  o.corsOrigin,
              }
            : undefined,
      },
    );

  /**
   * Autenticação Socket.IO.
   */
  io.use(
    (
      socket,
      next,
    ) => {
      o.verify(
        String(
          socket.handshake
            .auth?.token ??
            "",
        ),
      )
        .then(
          (pid) => {
            if (!pid) {
              return next(
                new Error(
                  "unauthorized",
                ),
              );
            }

            socket.data.pid =
              pid;

            next();
          },
        )
        .catch(() =>
          next(
            new Error(
              "unauthorized",
            ),
          ),
        );
    },
  );

  io.on(
    "connection",
    safe(
      async (
        socket: Socket,
      ) => {
        const pid: string =
          socket.data.pid;
        reconnectGrace.connected(pid);
        socket.use((packet, next) => {
          if (packets.allow(pid)) return next();
          const ack = packet[packet.length - 1];
          if (typeof ack === "function") ack({error: "rate_limited"});
        });

        /**
         * Todas as abas do mesmo jogador
         * recebem os mesmos eventos.
         */
        await socket.join(
          `p:${pid}`,
        );

        hub.setOnline(
          pid,
          true,
        );

        /**
         * =========================
         * QUEUE
         * =========================
         */

        socket.on("discord:unlink", safe(async (ack?: unknown) => {
          const error = await hub.unlinkDiscord(pid).catch(() => "failed");
          if (typeof ack === "function") ack({error});
          if (!error) io.in(`p:${pid}`).disconnectSockets(true);
        }));

        socket.on(
          "queue:join",
          safe(
            async (
              ack?: unknown,
            ) => {
              const error =
                await hub
                  .join(
                    pid,
                    now(),
                  )
                  .catch(
                    () =>
                      "offline" as const,
                  );

              if (
                typeof ack ===
                "function"
              ) {
                ack({
                  error,
                });
              }
            },
          ),
        );

        socket.on(
          "queue:leave",
          safe(() => {
            hub.leave(
              pid,
              now(),
            );
          }),
        );

        /**
         * =========================
         * DUO
         * =========================
         */

        socket.on(
          "duo:invite",
          safe(
            async (
              targetId:
                unknown,
              ack?: unknown,
            ) => {
              if (
                typeof targetId !==
                "string"
              ) {
                if (
                  typeof ack ===
                  "function"
                ) {
                  ack({
                    error:
                      "invalid",
                  });
                }

                return;
              }

              const error =
                await hub.duoInvite(
                  pid,
                  targetId,
                  now(),
                );

              if (
                typeof ack ===
                "function"
              ) {
                ack({
                  error,
                });
              }
            },
          ),
        );

        socket.on(
          "duo:accept",
          safe(
            async (
              ack?: unknown,
            ) => {
              const error =
                await hub.duoAccept(
                  pid,
                  now(),
                );

              if (
                typeof ack ===
                "function"
              ) {
                ack({
                  error,
                });
              }
            },
          ),
        );

        socket.on("duo:cancel", safe((ack?: unknown) => {
          const error = hub.duoCancel(pid);
          if (typeof ack === "function") ack({error});
        }));

        socket.on(
          "duo:reject",
          safe(
            (
              ack?: unknown,
            ) => {
              const error =
                hub.duoReject(
                  pid,
                );

              if (
                typeof ack ===
                "function"
              ) {
                ack({
                  error,
                });
              }
            },
          ),
        );

        socket.on(
          "duo:leave",
          safe(
            async (
              ack?: unknown,
            ) => {
              const error =
                await hub.duoLeave(
                  pid,
                );

              if (
                typeof ack ===
                "function"
              ) {
                ack({
                  error,
                });
              }
            },
          ),
        );

        /**
         * =========================
         * MATCH
         * =========================
         */

        socket.on(
          "match:accept",
          safe(() =>
            hub.accept(
              pid,
              now(),
            ),
          ),
        );

        socket.on(
          "match:veto",
          safe(
            (
              map: unknown,
            ) =>
              typeof map ===
                "string" &&
              hub.veto(
                pid,
                now(),
                map,
              ),
          ),
        );

        socket.on(
          "match:code",
          safe(
            (
              code: unknown,
            ) =>
              typeof code ===
                "string" &&
              hub.code(
                pid,
                now(),
                code,
              ),
          ),
        );

        socket.on(
          "match:cancel",
          safe(() =>
            hub.cancel(
              pid,
              now(),
            ),
          ),
        );
        socket.on("mod:reverify", safe(async (target: unknown, reason: unknown, ack: unknown) => {
          const error = typeof target === "string" && target.length <= 100 && typeof reason === "string" ? await hub.reverify(pid,target,reason,now()).catch(()=>"failed") : "invalid";
          if (typeof ack === "function") ack({error});
        }));
        socket.on("mod:abandonment", safe(async (matchId: unknown, quitter: unknown, ack: unknown) => {
          const error = typeof matchId === "string" && typeof quitter === "string" ? await hub.moderateAbandonment(pid, matchId, quitter, now()).catch(() => "failed") : "not_allowed";
          if (typeof ack === "function") ack({ error });
        }));
        socket.on("match:dodge", safe(async (matchId: unknown, ack: unknown) => {
          const error = typeof matchId === "string" ? await hub.dodge(pid, now(), matchId) : "not_allowed";
          if (typeof ack === "function") ack({ error });
        }));
        socket.on("match:dodge-requeue", safe(async (matchId: unknown, ack: unknown) => {
          const error = typeof matchId === "string" ? await hub.confirmDodgeRequeue(pid, now(), matchId).catch(() => "failed") : "not_allowed";
          if (typeof ack === "function") ack({ error });
        }));

        socket.on(
          "match:vote",
          safe(
            (
              team: unknown,
            ) =>
              (
                team === "A" ||
                team === "B" || team === "DRAW" || team === null
              ) &&
              hub.vote(
                pid,
                now(),
                team,
              ),
          ),
        );

        socket.on("match:evidence-remove", safe((key: unknown) => {
          if (typeof key === "string") hub.removeEvidence(pid, now(), key);
        }));
        socket.on("friends:presence",safe(async(ack:unknown)=>{
          if(typeof ack!=="function")return;
          try{ack({onlineIds:await hub.friendPresence(pid)});}catch{ack({error:"failed"});}
        }));
        socket.on(
          "match:chat",
          safe(
            (
              text: unknown,
            ) =>
              typeof text ===
                "string" &&
              hub.chat(
                pid,
                now(),
                text,
              ),
          ),
        );

        /**
         * =========================
         * DISCONNECT
         * =========================
         */

        socket.on(
          "disconnect",
          safe(
            async () => {
              /**
               * Se o jogador ainda possui
               * outra aba/socket conectado,
               * ele continua online.
               */
              const sockets =
                await io
                  .in(
                    `p:${pid}`,
                  )
                  .fetchSockets();

              if (
                sockets.length >
                0
              ) {
                return;
              }

              reconnectGrace.disconnected(pid, safe(async () => {
              // Recheck rooms to cover concurrent tab connections during disconnect.
              if ((await io.in(`p:${pid}`).fetchSockets()).length > 0) return;
              hub.setOnline(
                pid,
                false,
              );

              /**
               * Se estiver em Duo na fila,
               * leave() remove os dois.
               */
              hub.leave(
                pid,
                now(),
              );

              /**
               * Depois dissolve convites
               * ou a party em memória.
               */
              hub.duoDisconnect(
                pid,
              );
              }));
            },
          ),
        );

        /**
         * Estado inicial do socket.
         */
        hub.push(
          pid,
          now(),
        );

        hub.pushDuo(pid);

        socket.emit(
          "chat:history",
          await hub.history(
            pid,
          ),
        );
      },
    ),
  );

  return {
    http,
    io,
    hub,
  };
}
