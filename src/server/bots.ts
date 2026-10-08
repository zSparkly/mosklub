// Uso:
// pnpm bots -- --n 11
// pnpm bots -- --n 11 --win A
// pnpm bots -- --n 11 --win B
// pnpm bots -- --n 11 --win split
// pnpm bots -- --n 11 --fast
// pnpm bots -- --n 11 --url http://localhost:4000
//
// No container:
// node dist/bots.mjs --n 11 --url http://localhost:4000

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { PrismaClient } from "@prisma/client";
import { io } from "socket.io-client";

import {
  teamOf,
  unlockAt,
} from "@/lib/game/match";
import {
  isActive,
  type LiveState,
  type Team,
} from "@/lib/game/types";

const { values } = parseArgs({
  args: process.argv
    .slice(2)
    .filter((arg) => arg !== "--"),

  options: {
    n: {
      type: "string",
      default: "11",
    },

    url: {
      type: "string",
      default: "http://localhost:4000",
    },

    win: {
      type: "string",
      default: "A",
    },

    fast: {
      type: "boolean",
      default: false,
    },
  },
});

const secret =
  process.env.RT_BOT_SECRET ?? "";

if (secret.length < 32) {
  throw new Error(
    "RT_BOT_SECRET (32+ chars) é obrigatório",
  );
}

const botCount =
  Number(values.n ?? "11");

const url =
  values.url ??
  "http://localhost:4000";

const fast =
  values.fast ?? false;

type WinMode =
  | Team
  | "split";

function isWinMode(
  value: string,
): value is WinMode {
  return (
    value === "A" ||
    value === "B" ||
    value === "split"
  );
}

const rawWinMode =
  values.win ?? "A";

if (!isWinMode(rawWinMode)) {
  throw new Error(
    '--win precisa ser "A", "B" ou "split"',
  );
}

const winMode: WinMode =
  rawWinMode;

if (
  !Number.isInteger(botCount) ||
  botCount < 1
) {
  throw new Error(
    "--n precisa ser um número inteiro maior que 0",
  );
}

function randomDelay(
  min: number,
  max: number,
) {
  if (fast) {
    return (
      150 +
      Math.random() * 350
    );
  }

  return (
    min +
    Math.random() *
      (max - min)
  );
}

const delay = {
  queue: () =>
    randomDelay(
      500,
      1_500,
    ),

  ready: () =>
    randomDelay(
      1_000,
      4_000,
    ),

  veto: () =>
    randomDelay(
      3_000,
      8_000,
    ),

  lobbyCode: () =>
    randomDelay(
      2_000,
      5_000,
    ),

  chat: () =>
    randomDelay(
      1_000,
      4_000,
    ),

  resultVote: () =>
    randomDelay(
      2_000,
      12_000,
    ),

  evidence: () =>
    randomDelay(
      3_000,
      8_000,
    ),

  gg: () =>
    randomDelay(
      500,
      2_000,
    ),
};

const ids =
  Array.from(
    {
      length: botCount,
    },
    (_, i) =>
      `bot-${String(
        i + 1,
      ).padStart(
        2,
        "0",
      )}`,
  );

async function seedBots() {
  const db =
    new PrismaClient();

  try {
    for (
      const [i, id]
      of ids.entries()
    ) {
      const botNumber =
        String(
          i + 1,
        ).padStart(
          2,
          "0",
        );

      await db.player.upsert({
        where: {
          id,
        },

        update: {},

        create: {
          id,

          mosklubId:
            `MSK-BOT${String(
              i + 1,
            ).padStart(
              5,
              "0",
            )}`,

          isBot: true,

          name:
            `Bot${botNumber}`,

          rank:
            "diamond",

          rankScore:
            1000,
        },
      });
    }
  } finally {
    await db.$disconnect();
  }
}

const print =
  readFileSync(
    "scripts/fixtures/print.webp",
  );

const firstBot = (
  list: string[],
) =>
  list.find(
    (playerId) =>
      playerId.startsWith(
        "bot-",
      ),
  );

function winnerForBot(
  id: string,
): Team {
  if (
    winMode ===
    "split"
  ) {
    return Number(
      id.slice(-2),
    ) %
      2
      ? "A"
      : "B";
  }

  return winMode;
}

function connectBot(
  id: string,
) {
  const token =
    `bot:${secret}:${id}`;

  const socket =
    io(url, {
      path:
        "/rt/socket.io",

      auth: {
        token,
      },

      transports: [
        "websocket",
      ],
    });

  const done =
    new Set<string>();

  const once = (
    key: string,
    fn: () => unknown,
    waitMs: number,
  ) => {
    if (
      done.has(key)
    ) {
      return;
    }

    done.add(key);

    setTimeout(
      fn,
      Math.max(
        waitMs,
        0,
      ),
    );
  };

  socket.on(
    "connect_error",
    (error) => {
      console.error(
        `[${id}]`,
        error.message,
      );
    },
  );

  socket.on(
    "state",
    (
      state: LiveState,
    ) => {
      const match =
        state.match;

      // Um bot por time fala no lobby
      // e depois da partida.
      const speaker =
        match &&
        firstBot(
          match.teams[
            teamOf(
              match,
              id,
            ) ?? "A"
          ],
        ) === id;

      if (
        match &&
        speaker &&
        match.status ===
          "LOBBY_CREATING"
      ) {
        once(
          `hi:${match.id}`,
          () =>
            socket.emit(
              "match:chat",
              "gl hf",
            ),
          delay.chat(),
        );
      }

      if (
        match &&
        speaker &&
        match.status ===
          "COMPLETED"
      ) {
        once(
          `gg:${match.id}`,
          () =>
            socket.emit(
              "match:chat",
              "gg wp",
            ),
          delay.gg(),
        );
      }

      // Se não está em partida/fila,
      // entra novamente na fila.
      if (
        (!match ||
          !isActive(
            match.status,
          )) &&
        !state.queue &&
        state.me.cooldownUntil <
          state.now
      ) {
        return once(
          `q:${match?.id ?? "-"}`,
          () =>
            socket.emit(
              "queue:join",
            ),
          delay.queue(),
        );
      }

      if (!match) {
        return;
      }

      // READY CHECK
      if (
        match.status ===
          "READY_CHECK" &&
        !match.readyIds.includes(
          id,
        )
      ) {
        return once(
          `ready:${match.id}`,
          () =>
            socket.emit(
              "match:accept",
            ),
          delay.ready(),
        );
      }

      // VETO
      if (
        match.status ===
          "MAP_VETO" &&
        teamOf(
          match,
          id,
        ) ===
          match.vetoTurn &&
        firstBot(
          match.teams[
            match.vetoTurn
          ],
        ) === id
      ) {
        const remainingMaps =
          match.maps.filter(
            (map) =>
              !match.vetoes.some(
                (veto) =>
                  veto.map ===
                  map,
              ),
          );

        if (
          remainingMaps.length ===
          0
        ) {
          return;
        }

        const map =
          remainingMaps[
            Math.floor(
              Math.random() *
                remainingMaps.length,
            )
          ];

        return once(
          `veto:${match.id}:${match.vetoes.length}`,
          () =>
            socket.emit(
              "match:veto",
              map,
            ),
          delay.veto(),
        );
      }

      // CRIAÇÃO DO LOBBY
      if (
        match.status ===
          "LOBBY_CREATING" &&
        match.hostId === id
      ) {
        return once(
          `code:${match.id}`,
          () =>
            socket.emit(
              "match:code",
              `MSK-${
                1000 +
                Math.floor(
                  Math.random() *
                    9000,
                )
              }`,
            ),
          delay.lobbyCode(),
        );
      }

      // RESULTADO
      if (
        match.status ===
        "IN_PROGRESS"
      ) {
        const unlockDelay =
          Math.max(
            unlockAt(
              match,
            ) -
              state.now,
            0,
          );

        const team =
          winnerForBot(id);

        // Cada bot vota em um momento diferente
        // depois que a votação estiver liberada.
        once(
          `vote:${match.id}`,
          () =>
            socket.emit(
              "match:vote",
              team,
            ),
          unlockDelay +
            delay.resultVote(),
        );

        // Apenas um bot envia o print.
        if (
          firstBot(
            match.playerIds,
          ) === id
        ) {
          once(
            `evidence:${match.id}`,
            () => {
              void fetch(
                `${url}/rt/evidence`,
                {
                  method:
                    "POST",

                  headers: {
                    authorization:
                      `Bearer ${token}`,
                  },

                  body:
                    new Uint8Array(
                      print,
                    ),
                },
              );
            },
            unlockDelay +
              delay.evidence(),
          );
        }
      }
    },
  );
}

void seedBots().then(
  () => {
    ids.forEach(
      connectBot,
    );

    console.log(
      `[bots] ${ids.length} conectando em ${url}${fast ? " [FAST]" : ""}`,
    );
  },
);