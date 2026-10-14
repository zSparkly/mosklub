"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db/client";
import { applyQuitPenalty, invalidateMatch, resolveReview } from "@/lib/db/ledger";
import { getMe, isMod } from "@/lib/db/me";
import { parsePlayerPatch } from "@/lib/game/mod";
import type { Team } from "@/lib/game/types";
import { unplayedAccounts } from "@/lib/db/unplayed-accounts";

export async function unplayedAccountsAction(page = 1, query = "") {
  await requireMod();
  return unplayedAccounts(db, page, query);
}

async function requireMod() {
  const me = await getMe();
  if (!me || !isMod(me)) throw new Error("forbidden");
  return me;
}
const done = (ok: boolean, n?: number) => {
  revalidatePath("/[locale]/app", "layout");
  return { ok, n };
};

export async function resolveAction(matchId: string, winner: Team) {
  const me = await requireMod();
  if (winner !== "A" && winner !== "B") return { ok: false };
  return done(await resolveReview(db, matchId, winner, me.id, Date.now()));
}

export async function invalidateAction(matchId: string, reason: string) {
  const me = await requireMod();
  if (me.role !== "ADMIN" && me.role !== "OWNER") throw new Error("forbidden");
  const r = String(reason ?? "").trim().slice(0, 300);
  if (!r) return { ok: false };
  const n = await invalidateMatch(db, matchId, me.id, r, Date.now());
  return n === null ? { ok: false } : done(true, n);
}

export async function penaltyAction(matchId: string, playerId: string) {
  const me = await requireMod();
  return done((await applyQuitPenalty(db, matchId, playerId, me.id)) > 0);
}

export async function updatePlayerAction(playerId: string, body: Record<string, unknown>) {
  await requireMod();
  const patch = parsePlayerPatch(body);
  await db.$transaction(async tx => {
    await tx.player.update({ where: { id: playerId }, data: patch });
    if (patch.tags) await tx.player.updateMany({where:{id:playerId,selectedTag:{notIn:patch.tags}},data:{selectedTag:null}});
  });
  return done(true);
}

export async function findPlayersAction(q: string) {
  await requireMod();
  const term = String(q ?? "").trim();
  if (term.length < 2) return [];
  return db.player.findMany({
    where: { OR: [{ name: { contains: term, mode: "insensitive" } }, { nickname: { contains: term, mode: "insensitive" } }, { mrId: term }, { mosklubId: { equals: term, mode: "insensitive" } }] },
    take: 20,
    select: { id: true, name: true, nickname: true, mosklubId: true, verificationStatus: true, role: true, isBot: true, mrId: true, rank: true, rankSource: true, tags: true, bannedUntil: true },
  });
}
