import type { LeaderRow, Tag } from "./types";

export function rewardSlots<T extends { tags: Tag[] }>(rows: T[]): Set<number> {
  const slots = new Set<number>();
  rows.forEach((r, i) => {
    if (slots.size < 10 && !r.tags.includes("MSK")) slots.add(i);
  });
  return slots;
}

export function rankRows(rows: Omit<LeaderRow, "position" | "rewardEligible">[]): LeaderRow[] {
  const sorted = [...rows].sort((a, b) => b.points - a.points || b.wins - a.wins || a.player.name.localeCompare(b.player.name));
  const slots = rewardSlots(sorted.map((r) => r.player));
  return sorted.map((r, i) => ({ ...r, position: i + 1, rewardEligible: slots.has(i) }));
}
