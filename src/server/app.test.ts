import { mkdtemp } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import sharp from "sharp";
import { io as connect } from "socket.io-client";
import {
  afterEach,
  beforeEach,
  expect,
  it,
} from "vitest";

import * as M from "@/lib/game/match";
import type { LiveState } from "@/lib/game/types";
import {
  mkPlayers,
  resetDb,
  tdb,
} from "@/test/db";
import { toInProgress } from "@/test/flow";

import {
  createGameServer,
  MAX_UPLOAD,
} from "./app";

const T0 = 1_700_000_000_000;

let clock = T0;
let srv: ReturnType<
  typeof createGameServer
>;
let base = "";

beforeEach(async () => {
  await resetDb();

  clock = T0;

  const uploadDir =
    await mkdtemp(
      join(tmpdir(), "mk-"),
    );

  srv = createGameServer({
    db: tdb,
    verify: async (t) =>
      t.startsWith("ok:")
        ? t.slice(3)
        : null,
    uploadDir,
    now: () => clock,
  });

  await new Promise<void>((r) =>
    srv.http.listen(
      0,
      "127.0.0.1",
      r,
    ),
  );

  base = `http://127.0.0.1:${
    (
      srv.http.address() as AddressInfo
    ).port
  }`;
});

afterEach(async () => {
  await new Promise<void>((r) =>
    srv.io.close(() => r()),
  );

  await srv.hub.flush();
});

const sock = (
  token: string,
) =>
  connect(base, {
    path: "/rt/socket.io",
    auth: {
      token,
    },
    transports: ["websocket"],
    reconnection: false,
  });

it(
  "socket sem token é recusado; com token recebe o estado",
  async () => {
    const bad = sock("");

    expect(
      (
        await new Promise<Error>(
          (r) =>
            bad.on(
              "connect_error",
              r,
            ),
        )
      ).message,
    ).toBe("unauthorized");

    bad.close();

    await mkPlayers(1);

    const ok = sock("ok:p0");

    expect(
      (
        await new Promise<LiveState>(
          (r) =>
            ok.on("state", r),
        )
      ).me.id,
    ).toBe("p0");

    ok.close();
  },
);

it(
  "upload: auth, timing, participante, tamanho, tipo e caminho",
  async () => {
    const ids =
      await mkPlayers(12);

    await tdb.player.create({
      data: {
        id: "fora",
        mosklubId:
          "MSK-TESTFORA",
        name: "F",
        rank: "gold",
        rankScore: 800,
      },
    });

    await toInProgress(
      srv.hub,
      ids,
      clock,
    );

    const img = await sharp({
      create: {
        width: 32,
        height: 32,
        channels: 3,
        background: "#e00000",
      },
    })
      .png()
      .toBuffer();

    const post = (
      token: string | null,
      body: Buffer,
    ) =>
      fetch(
        `${base}/rt/evidence`,
        {
          method: "POST",
          headers: token
            ? {
                authorization:
                  `Bearer ${token}`,
              }
            : {},
          body: new Uint8Array(
            body,
          ),
        },
      );

    expect(
      (
        await post(
          null,
          img,
        )
      ).status,
    ).toBe(401);

    expect(
      (
        await post(
          "ok:p0",
          img,
        )
      ).status,
    ).toBe(409);

    clock += M.LOCK_MS;

    expect(
      (
        await post(
          "ok:fora",
          img,
        )
      ).status,
    ).toBe(409);

    expect(
      (
        await post(
          "ok:p0",
          Buffer.from(
            "nao sou imagem",
          ),
        )
      ).status,
    ).toBe(415);

    expect(
      (
        await post(
          "ok:p0",
          Buffer.alloc(
            MAX_UPLOAD + 1,
          ),
        )
      ).status,
    ).toBe(413);

    const ok = await post(
      "ok:p0",
      img,
    );

    expect(ok.status).toBe(201);

    const { key } =
      (await ok.json()) as {
        key: string;
      };

    expect(
      srv.hub.current("p0")!
        .evidence,
    ).toBe(key);

    expect(
      (
        await fetch(
          `${base}/rt/evidence/${key}`,
        )
      ).headers.get(
        "content-type",
      ),
    ).toBe("image/webp");

    expect(
      (
        await fetch(
          `${base}/rt/evidence/..%2F..%2Fetc%2Fpasswd`,
        )
      ).status,
    ).toBe(404);
  },
);

it(
  "imagem gigante em pixels (bomba de descompressão) é recusada",
  async () => {
    const ids =
      await mkPlayers(12);

    await toInProgress(
      srv.hub,
      ids,
      clock,
    );

    clock += M.LOCK_MS;

    const bomb = await sharp({
      create: {
        width: 6000,
        height: 6000,
        channels: 3,
        background: "#000",
      },
    })
      .png({
        compressionLevel: 9,
      })
      .toBuffer();

    expect(
      bomb.length,
    ).toBeLessThan(
      5 * 1024 * 1024,
    );

    const res = await fetch(
      `${base}/rt/evidence`,
      {
        method: "POST",
        headers: {
          authorization:
            "Bearer ok:p0",
        },
        body: new Uint8Array(
          bomb,
        ),
      },
    );

    expect(res.status).toBe(415);
  },
);

it(
  "chat pelo socket: um manda, o outro recebe",
  async () => {
    const ids =
      await mkPlayers(12);

    await toInProgress(
      srv.hub,
      ids,
      clock,
    );

    const a = sock("ok:p0");
    const b = sock("ok:p1");

    await Promise.all([
      new Promise((r) =>
        a.on("state", r),
      ),
      new Promise((r) =>
        b.on("state", r),
      ),
    ]);

    const got =
      new Promise<{
        text: string;
        playerId: string;
      }>((r) =>
        b.on("chat", r),
      );

    a.emit(
      "match:chat",
      "gl hf",
    );

    const line = await got;

    expect(
      line,
    ).toMatchObject({
      text: "gl hf",
      playerId: "p0",
    });

    a.close();
    b.close();
  },
);