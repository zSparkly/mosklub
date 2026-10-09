import { RANKS, rankScore, type RankSlug } from "@/lib/game-data";
import type { Tag } from "./types";
import { BADGES } from "./badges";

const TAGS: Tag[] = BADGES;
export type PlayerPatch = { tags?: Tag[]; rank?: RankSlug; rankScore?: number; bannedUntil?: Date | null };

export function parsePlayerPatch(body: Record<string, unknown>): PlayerPatch {
  const out: PlayerPatch = {};
  if (Array.isArray(body.tags)) out.tags = TAGS.filter((t) => (body.tags as unknown[]).includes(t));
  if (RANKS.some((r) => r.slug === body.rank)) {
    out.rank = body.rank as RankSlug;
    out.rankScore = rankScore(out.rank);
  }
  if (body.bannedUntil === null) out.bannedUntil = null;
  else if (typeof body.bannedUntil === "string" && !Number.isNaN(Date.parse(body.bannedUntil))) out.bannedUntil = new Date(body.bannedUntil);
  return out;
}
