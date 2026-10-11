import type { Prisma, PrismaClient } from "@prisma/client";
import { dodgeCost } from "@/lib/game/dodge";
import { complete, teamOf } from "@/lib/game/match";
import type { LiveMatch, Team } from "@/lib/game/types";
import { fromRow, matchRow } from "./matches";

export const BASE_POINTS = 1000;
type Tx = Prisma.TransactionClient;

export async function pointsOf(db: PrismaClient, seasonId: number, playerId: string) {
  const r = await db.pointTx.aggregate({ where: { seasonId, playerId }, _sum: { amount: true } });
  return BASE_POINTS + (r._sum.amount ?? 0);
}

async function insertDeltas(tx: Tx, m: LiveMatch) {
  const { count } = await tx.pointTx.createMany({
    data: Object.entries(m.deltas ?? {}).map(([playerId, amount]) => ({
      dedupeKey: `${m.id}:${playerId}:MATCH`,
      seasonId: m.seasonId,
      matchId: m.id,
      playerId,
      amount,
      kind: "MATCH" as const,
    })),
    skipDuplicates: true,
  });
  if (count > 0) await tx.player.updateMany({ where: { id: { in: m.playerIds } }, data: { matchesPlayed: { increment: 1 } } });
  return count;
}

/** Fecha a partida no banco junto com os pontos. Rodar de novo não duplica. */
export function recordCompletion(db: PrismaClient, m: LiveMatch) {
  return db.$transaction(async (tx) => {
    const claimed = await tx.match.updateMany({ where: { id: m.id, status: { notIn: ["INVALIDATED", "CANCELLED"] } }, data: matchRow(m) });
    if (!claimed.count) return 0;
    return insertDeltas(tx, m);
  });
}

/** O updateMany condicional trava a linha: o segundo moderador pega count 0. */
export function resolveReview(db: PrismaClient, matchId: string, winner: Team, modId: string, now: number) {
  return db.$transaction(async (tx) => {
    const row = await tx.match.findUnique({ where: { id: matchId } });
    if (!row || row.status !== "UNDER_REVIEW") return false;
    const m = complete(fromRow(row), winner, now);
    const claimed = await tx.match.updateMany({
      where: { id: matchId, status: "UNDER_REVIEW" },
      data: { ...matchRow(m), modById: modId, modAt: new Date(now) },
    });
    if (claimed.count === 0) return false;
    await insertDeltas(tx, m);
    return true;
  });
}

/** Devolve o nº de estornos, ou null quando a partida não estava anulável. */
export function invalidateMatch(db: PrismaClient, matchId: string, modId: string, reason: string, now: number) {
  return db.$transaction(async (tx): Promise<number | null> => {
    const row = await tx.match.findUnique({ where: { id: matchId } });
    if (!row) return null;
    const m: LiveMatch = { ...fromRow(row), status: "INVALIDATED" };
    const claimed = await tx.match.updateMany({
      where: { id: matchId, status: { in: ["COMPLETED", "UNDER_REVIEW"] } },
      data: { status: "INVALIDATED", state: m as unknown as Prisma.InputJsonValue, modById: modId, modReason: reason, modAt: new Date(now) },
    });
    if (claimed.count === 0) return null;
    const txs = await tx.pointTx.findMany({ where: { matchId, kind: { not: "REVERSAL" } } });
    const countedPlayers = [...new Set(txs.filter(t => t.kind === "MATCH").map(t => t.playerId))];
    if (countedPlayers.length) await tx.player.updateMany({
      where: { id: { in: countedPlayers }, matchesPlayed: { gt: 0 } },
      data: { matchesPlayed: { decrement: 1 } },
    });
    const { count } = await tx.pointTx.createMany({
      data: txs.map((t) => ({
        dedupeKey: `rev:${t.id}`,
        seasonId: t.seasonId,
        matchId,
        playerId: t.playerId,
        amount: -t.amount,
        kind: "REVERSAL" as const,
        reversedTxId: t.id,
        byPlayerId: modId,
      })),
      skipDuplicates: true,
    });
    return count;
  });
}

export async function applyQuitPenalty(db: PrismaClient, matchId: string, playerId: string, modId: string, cancelled?: LiveMatch) {
  return db.$transaction(async tx => {
  const claimed = await tx.match.updateMany({ where: { id: matchId, status: { in: cancelled ? ["IN_PROGRESS"] : ["COMPLETED", "UNDER_REVIEW"] } }, data: cancelled ? { ...matchRow(cancelled), modById: modId, modAt: new Date(cancelled.finishedAt!), modReason: cancelled.cancellationReason } : { id: matchId } });
  if (!claimed.count) return 0;
  const row = await tx.match.findUnique({ where: { id: matchId } });
  if (!row) return 0;
  const m = fromRow(row);
  const team = teamOf(m, playerId);
  if (!team) return 0;
  const amount = dodgeCost(m, playerId);
  const { count } = await tx.pointTx.createMany({
    data: [{ dedupeKey: `${matchId}:${playerId}:QUIT_PENALTY`, seasonId: m.seasonId, matchId, playerId, amount, kind: "QUIT_PENALTY", byPlayerId: modId }],
    skipDuplicates: true,
  });
  return count;
  });
}
