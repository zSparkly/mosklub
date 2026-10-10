import type { Prisma, PrismaClient } from "@prisma/client";
import { ACTIVE_STATUSES, type LiveMatch } from "@/lib/game/types";

export const matchRow = (m: LiveMatch) => ({
  status: m.status,
  state: m as unknown as Prisma.InputJsonValue,
  winner: m.winner,
  map: m.selectedMap,
  finishedAt: m.finishedAt ? new Date(m.finishedAt) : null,
});
export const fromRow = (r: { state: Prisma.JsonValue; number?: number }) => ({ ...r.state as unknown as LiveMatch, ...(r.number === undefined ? {} : { number: r.number }) });

export function insertMatch(db: PrismaClient, m: LiveMatch) {
  return db.match.create({
    data: {
      id: m.id,
      seasonId: m.seasonId,
      createdAt: new Date(m.createdAt),
      ...matchRow(m),
      seats: { create: m.playerIds.map((playerId) => ({ playerId, team: m.teams.A.includes(playerId) ? "A" : "B" })) },
    },
  });
}

export const saveMatch = (db: PrismaClient, m: LiveMatch) => db.match.update({ where: { id: m.id }, data: matchRow(m) });

export async function loadActive(db: PrismaClient) {
  return (await db.match.findMany({ where: { status: { in: ACTIVE_STATUSES } } })).map(fromRow);
}
