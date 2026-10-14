import { Prisma, type PrismaClient } from "@prisma/client";

/** All seasons. Exclude staff, bots and anyone with recorded or ongoing play. */
export async function unplayedAccounts(db: PrismaClient, page = 1, query = "") {
  const term = String(query ?? "").trim().slice(0, 100);
  const where: Prisma.PlayerWhereInput = {
    isBot: false,
    role: "PLAYER",
    matchesPlayed: 0,
    seats: { none: { match: { OR: [
      { status: { in: ["READY_CHECK", "MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS", "COMPLETED", "UNDER_REVIEW", "INVALIDATED"] } },
      { state: { path: ["startedAt"], gt: 0 } },
    ] } } },
    ...(term ? { OR: [
      { name: { contains: term, mode: "insensitive" } },
      { nickname: { contains: term, mode: "insensitive" } },
      { mosklubId: { contains: term, mode: "insensitive" } },
    ] } : {}),
  };
  return db.$transaction(async tx => {
    const total = await tx.player.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / 50));
    const currentPage = Math.min(totalPages, Math.max(1, Number.isSafeInteger(page) ? page : 1));
    const rows = await tx.player.findMany({ where, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (currentPage - 1) * 50, take: 50,
      select: { id: true, name: true, nickname: true, mosklubId: true, createdAt: true, verificationStatus: true, bannedUntil: true } });
    return { rows, total, page: currentPage, totalPages };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}
