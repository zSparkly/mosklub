import { beforeEach, expect, it } from "vitest";

import * as M from "@/lib/game/match";
import type { LiveMatch } from "@/lib/game/types";
import {
  mkPlayers,
  resetDb,
  tdb,
} from "@/test/db";

import {
  applyQuitPenalty,
  invalidateMatch,
  pointsOf,
  recordCompletion,
  resolveReview,
} from "./ledger";
import {
  insertMatch,
  saveMatch,
} from "./matches";
import {
  leaderboard,
  matchPage,
  recentMatches,
} from "./queries";

const T0 =
  1_700_000_000_000;

async function seeded(
  review = false,
) {
  const ids =
    await mkPlayers(12);

  const base =
    M.createMatch(
      review
        ? "m-review"
        : "m-done",
      1,
      T0,
      ids.map((id) => ({
        id,
        mm: 1000,
      })),
    );

  await insertMatch(
    tdb,
    base,
  );

  const m: LiveMatch =
    review
      ? {
          ...base,
          status:
            "UNDER_REVIEW",
          reviewReason:
            "split",
          finishedAt:
            T0 + 1,
        }
      : M.complete(
          base,
          "A",
          T0 + 1,
        );

  if (review) {
    await saveMatch(
      tdb,
      m,
    );
  } else {
    await recordCompletion(
      tdb,
      m,
    );
  }

  return m;
}

beforeEach(resetDb);

it(
  "resultado grava 12 lançamentos uma vez só",
  async () => {
    const m =
      await seeded();

    expect(
      await recordCompletion(
        tdb,
        m,
      ),
    ).toBe(0);

    expect(
      await tdb.pointTx.count(),
    ).toBe(12);

    expect(
      await pointsOf(
        tdb,
        1,
        m.teams.A[0],
      ),
    ).toBe(1016);

    expect(
      (
        await tdb.player.findUnique(
          {
            where: {
              id: m.teams.A[0],
            },
          },
        )
      )!.matchesPlayed,
    ).toBe(1);
  },
);

it(
  "anular junto e de novo estorna uma vez",
  async () => {
    const m =
      await seeded();

    const r =
      await Promise.all([
        invalidateMatch(
          tdb,
          m.id,
          "mod1",
          "print falso",
          T0 + 2,
        ),
        invalidateMatch(
          tdb,
          m.id,
          "mod2",
          "duplo",
          T0 + 2,
        ),
      ]);

    expect(r).toContain(12);
    expect(r).toContain(null);
    expect((await tdb.player.findUnique({ where: { id: m.teams.A[0] } }))!.matchesPlayed).toBe(0);
    expect(await recordCompletion(tdb, m)).toBe(0);
    expect(await applyQuitPenalty(tdb, m.id, m.teams.A[0], "mod1")).toBe(0);

    expect(
      await invalidateMatch(
        tdb,
        m.id,
        "mod1",
        "terceira",
        T0 + 3,
      ),
    ).toBeNull();

    expect(
      await pointsOf(
        tdb,
        1,
        m.teams.A[0],
      ),
    ).toBe(1000);

    expect(
      (
        await tdb.match.findUnique(
          {
            where: {
              id: m.id,
            },
          },
        )
      )!.status,
    ).toBe(
      "INVALIDATED",
    );
  },
);

it(
  "revisão: só o primeiro moderador decide",
  async () => {
    const m =
      await seeded(true);

    const r =
      await Promise.all([
        resolveReview(
          tdb,
          m.id,
          "A",
          "mod1",
          T0 + 2,
        ),
        resolveReview(
          tdb,
          m.id,
          "B",
          "mod2",
          T0 + 2,
        ),
      ]);

    expect(
      r.filter(Boolean),
    ).toHaveLength(1);

    expect(
      await tdb.pointTx.count(),
    ).toBe(12);

    expect(
      await resolveReview(
        tdb,
        m.id,
        "A",
        "mod1",
        T0 + 3,
      ),
    ).toBe(false);
  },
);

it(
  "quit custa 1,5x e não duplica",
  async () => {
    const m =
      await seeded();

    const p =
      m.teams.B[0];

    expect(
      await applyQuitPenalty(
        tdb,
        m.id,
        p,
        "mod",
      ),
    ).toBe(1);

    expect(
      await applyQuitPenalty(
        tdb,
        m.id,
        p,
        "mod",
      ),
    ).toBe(0);

    expect(
      await pointsOf(
        tdb,
        1,
        p,
      ),
    ).toBe(
      1000 - 16 - 24,
    );

    expect(
      await applyQuitPenalty(
        tdb,
        m.id,
        "nao-jogou",
        "mod",
      ),
    ).toBe(0);
  },
);

it(
  "leaderboard: pontos, V/D e vaga pulando MSK",
  async () => {
    const m =
      await seeded();

    await tdb.player.update({
      where: {
        id: m.teams.A[0],
      },
      data: {
        tags: ["MSK"],
      },
    });

    /**
     * Este teste é sobre leaderboard,
     * não sobre MD10.
     *
     * Então todos os jogadores aqui
     * já estão calibrados.
     */
    await tdb.player.updateMany({
      where: {
        id: {
          in: m.playerIds,
        },
      },
      data: {
        matchesPlayed: 10,
      },
    });

    const rows =
      await leaderboard(
        tdb,
        1,
      );

    expect(
      rows,
    ).toHaveLength(12);

    expect(
      rows
        .slice(0, 6)
        .every(
          (r) =>
            r.points ===
              1016 &&
            r.wins === 1,
        ),
    ).toBe(true);

    expect(
      rows.find(
        (r) =>
          r.player.id ===
          m.teams.A[0],
      )!.rewardEligible,
    ).toBe(false);

    expect(
      rows.filter(
        (r) =>
          r.rewardEligible,
      ),
    ).toHaveLength(10);
  },
);

it(
  "leaderboard: jogador em MD10 fica oculto até completar 10 partidas",
  async () => {
    const m =
      await seeded();

    /**
     * Primeiro deixa todos
     * já calibrados.
     */
    await tdb.player.updateMany({
      where: {
        id: {
          in: m.playerIds,
        },
      },
      data: {
        matchesPlayed: 10,
      },
    });

    const novatoId =
      m.playerIds[0];

    /**
     * Este jogador ainda
     * está na MD10.
     */
    await tdb.player.update({
      where: {
        id: novatoId,
      },
      data: {
        matchesPlayed: 9,
      },
    });

    const duringMd10 =
      await leaderboard(
        tdb,
        1,
      );

    expect(
      duringMd10.some(
        (row) =>
          row.player.id ===
          novatoId,
      ),
    ).toBe(false);

    expect(
      duringMd10,
    ).toHaveLength(11);

    /**
     * Completa a MD10.
     */
    await tdb.player.update({
      where: {
        id: novatoId,
      },
      data: {
        matchesPlayed: 10,
      },
    });

    const afterMd10 =
      await leaderboard(
        tdb,
        1,
      );

    expect(
      afterMd10.some(
        (row) =>
          row.player.id ===
          novatoId,
      ),
    ).toBe(true);

    expect(
      afterMd10,
    ).toHaveLength(12);
  },
);

it(
  "matchPage e recentMatches não entregam nomes antes do veto nem código pra quem está fora",
  async () => {
    const ids =
      await mkPlayers(12);

    const m =
      M.createMatch(
        "m-rc",
        1,
        T0,
        ids.map((id) => ({
          id,
          mm: 1000,
        })),
      );

    await insertMatch(
      tdb,
      m,
    );

    expect(
      (
        await matchPage(
          tdb,
          m.id,
          "p0",
        )
      )!.players,
    ).toEqual({});

    const live: LiveMatch = {
      ...m,
      status:
        "IN_PROGRESS",
      maps: [
        "a",
        "b",
        "c",
      ],
      lobbyCode:
        "MSK-9",
      resultVotes: {
        p0: "A",
      },
    };

    await saveMatch(
      tdb,
      live,
    );

    const pub =
      (
        await recentMatches(
          tdb,
          200,
          "fora",
        )
      ).matches[0];

    expect(
      pub.lobbyCode,
    ).toBeNull();

    expect(
      pub.resultVotes,
    ).toEqual({});

    expect(
      (
        await matchPage(
          tdb,
          m.id,
          "fora",
        )
      )!.match
        .lobbyCode,
    ).toBeNull();

    expect(
      (
        await matchPage(
          tdb,
          m.id,
          "p1",
        )
      )!.match
        .resultVotes,
    ).toEqual({});
  },
);
