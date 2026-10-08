import {
  beforeEach,
  expect,
  it,
} from "vitest";

import {
  mkPlayers,
  resetDb,
  tdb,
} from "@/test/db";

import { makeVerify } from "./auth";

const SECRET = "x".repeat(32);

beforeEach(resetDb);

it(
  "token de bot só vale pra jogador bot e com o segredo certo",
  async () => {
    const [bot] =
      await mkPlayers(1);

    await tdb.player.create({
      data: {
        id: "human",
        mosklubId:
          "MSK-TESTHUMAN",
        name: "H",
        rank: "gold",
        rankScore: 800,
      },
    });

    const verify = makeVerify(
      tdb,
      {
        RT_BOT_SECRET:
          SECRET,
      },
    );

    expect(
      await verify(
        `bot:${SECRET}:${bot}`,
      ),
    ).toBe(bot);

    expect(
      await verify(
        `bot:${SECRET}:human`,
      ),
    ).toBeNull();

    expect(
      await verify(
        `bot:${"y".repeat(32)}:${bot}`,
      ),
    ).toBeNull();

    expect(
      await verify(""),
    ).toBeNull();

    expect(
      await verify("lixo"),
    ).toBeNull();
  },
);

it(
  "segredo curto ou ausente desliga os bots",
  async () => {
    const [bot] =
      await mkPlayers(1);

    expect(
      await makeVerify(
        tdb,
        {
          RT_BOT_SECRET:
            "curto",
        },
      )(
        `bot:curto:${bot}`,
      ),
    ).toBeNull();

    expect(
      await makeVerify(
        tdb,
        {},
      )(
        `bot::${bot}`,
      ),
    ).toBeNull();
  },
);