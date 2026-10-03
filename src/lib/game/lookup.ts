import { rankScore, type RankSlug } from "@/lib/game-data";
import { hash } from "./rng";

const POOL: RankSlug[] = ["gold", "platinum", "diamond", "grandmaster", "celestial", "eternity"];

export const isValidMrId = (s: string) => /^\d{6,12}$/.test(s.trim());

export function fakeLookup(mrId: string) {
  const id = mrId.trim();
  const rank = POOL[hash(id) % POOL.length];
  return { officialName: `Rival${id.slice(-4)}`, rank, rankScore: rankScore(rank), source: "fake" as const };
}

export type Lookup = { officialName: string; rank: RankSlug; rankScore: number; source: "fake" | "api" };
