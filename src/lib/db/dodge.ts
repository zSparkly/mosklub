import type { PrismaClient } from "@prisma/client";
import { matchRow } from "./matches";
import { sanctionMs, SANCTION_WINDOW_MS } from "@/lib/game/dodge";
import type { LiveMatch } from "@/lib/game/types";
export type RequeueTicket = { playerId: string; matchId: string; name: string; confirmed: boolean; kicked?: boolean };
export async function recordDodge(db: PrismaClient, m: LiveMatch, pid: string, name: string, amount: number, now: number, partnerId?: string) {
  return db.$transaction(async tx => {
    const claimed = await tx.match.updateMany({ where: { id: m.id, status: { in: ["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"] } }, data: matchRow(m) });
    if (!claimed.count) throw Error("already_finished");
    await tx.$queryRaw`SELECT "id" FROM "Player" WHERE "id"=${pid} FOR UPDATE`;
    const cutoff = new Date(now - SANCTION_WINDOW_MS);
    const issuedAt = new Date(now);
    const [count] = await tx.$queryRaw<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM "QueueSanction" WHERE "playerId"=${pid} AND "issuedAt">${cutoff} AND "issuedAt"<=${issuedAt}`;
    const duration = sanctionMs(count.count);
    const until = new Date(now + duration);
    await tx.$executeRaw`INSERT INTO "QueueSanction" ("playerId","matchId","until","issuedAt") VALUES (${pid},${m.id},${until},${issuedAt})`;
    await tx.player.update({ where: { id: pid }, data: { cooldownUntil: until } });
    await tx.pointTx.create({ data: { dedupeKey: `${m.id}:${pid}:QUIT_PENALTY`, seasonId: m.seasonId, matchId: m.id, playerId: pid, amount, kind: "QUIT_PENALTY" } });
    for (const id of m.playerIds.filter(id => id !== pid)) {
      await tx.$executeRaw`INSERT INTO "DodgeRequeue" ("playerId","matchId","name","kicked") VALUES (${id},${m.id},${name},${id === partnerId}) ON CONFLICT ("playerId") DO UPDATE SET "matchId"=EXCLUDED."matchId","name"=EXCLUDED."name","kicked"=EXCLUDED."kicked","confirmed"=FALSE`;
    }
    return { until: until.getTime(), nextPenaltyMs: sanctionMs(count.count + 1) };
  });
}
