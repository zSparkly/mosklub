import { HEROES, type HeroClass } from "@/lib/game-data";
import { rand } from "./rng";
import type { PlayerRole } from "./types";

const ROLE_CLASS: Record<PlayerRole, HeroClass | null> = { MAIN_TANK:"VANGUARD",OFF_TANK:"VANGUARD",HITSCAN_DPS:"DUELIST",FLEX_DPS:"DUELIST",TANK: "VANGUARD", DPS: "DUELIST", SUP: "STRATEGIST", FLEX: null };

export function favoriteHeroes(role: PlayerRole, ...key: (string | number)[]): string[] {
  const cls = ROLE_CLASS[role];
  const pool = HEROES.filter((h) => !cls || h.cls === cls).map((h) => h.slug);
  return [...pool].sort((a, b) => rand(...key, a) - rand(...key, b)).slice(0, 3);
}
