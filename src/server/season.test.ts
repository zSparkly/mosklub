import { beforeEach, expect, it } from "vitest";
import { pointsOf, recordCompletion } from "@/lib/db/ledger";
import { insertMatch } from "@/lib/db/matches";
import * as M from "@/lib/game/match";
import { mkPlayers, resetDb, tdb } from "@/test/db";
import { closeSeason } from "./season-close";

beforeEach(resetDb);
const T0 = 1_700_000_000_000;

it("fecha: snapshot, elegíveis sem MSK, nova season do zero", async () => {
  const ids = await mkPlayers(12);
  const m = M.createMatch("s1", 1, T0, ids.map((id) => ({ id, mm: 1000 })));
  await insertMatch(tdb, m);
  await recordCompletion(tdb, M.complete(m, "A", T0 + 1));
  await tdb.player.update({ where: { id: m.teams.A[0] }, data: { tags: ["MSK"] } });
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
  const eligible = await closeSeason(tdb, new Date(T0 + 2), "Season 2");
  expect(eligible).toHaveLength(10);
  expect(eligible.some((r) => r.player.id === m.teams.A[0])).toBe(false);
  expect(await tdb.seasonResult.count({ where: { seasonId: 1 } })).toBe(12);
  const s2 = await tdb.season.findFirstOrThrow({ where: { endedAt: null } });
  expect(s2.name).toBe("Season 2");
  expect(await pointsOf(tdb, s2.id, m.teams.A[1])).toBe(1000);
});

it("recusa com partida ativa ou em revisão", async () => {
  const ids = await mkPlayers(12);
  await insertMatch(tdb, M.createMatch("viva", 1, T0, ids.map((id) => ({ id, mm: 1000 }))));
  await expect(closeSeason(tdb, new Date(T0), "Season 2")).rejects.toThrow(/ativa/);
});
