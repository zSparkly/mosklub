/** Assign exactly one selected role; FLEX consumes no limited slot. */
const COMPOSITIONS = [
  { TANK: 3, SUP: 2, DPS: 1 },
  { TANK: 2, SUP: 2, DPS: 2 },
  { TANK: 1, SUP: 2, DPS: 3 },
  { TANK: 2, SUP: 3, DPS: 1 },
];
type RolePlayer = { id: string; playRoles?: string[] };

export function assignRoles(players: RolePlayer[], limit = 3): Record<string, string> | null {
  if (limit === 3 && players.length === 6) {
    for (const composition of COMPOSITIONS) {
      const assigned = assignWithin(players, composition);
      if (assigned) return assigned;
    }
  }
  return assignWithin(players, { TANK: limit, SUP: limit, DPS: limit });
}

/** FLEX can fill any remaining composition slot without acquiring a hard limit. */
export function compositionPenalty(assigned: Record<string, string>): number {
  const counts: Record<string, number> = { DPS: 0, SUP: 0, TANK: 0 };
  for (const role of Object.values(assigned)) if (role !== "FLEX") counts[role]++;
  return Math.min(...COMPOSITIONS.map(target => Object.entries(target).reduce((cost, [role, slots]) => cost + Math.max(0, counts[role] - slots), 0)));
}

function assignWithin(players: RolePlayer[], capacities: Record<string, number>): Record<string, string> | null {
  const counts: Record<string, number> = { DPS: 0, SUP: 0, TANK: 0 };
  const assigned: Record<string, string> = {};
  const options = (p: typeof players[number]) => {
    const roles = [...new Set(p.playRoles ?? [])].filter(r => ["DPS", "SUP", "TANK", "FLEX"].includes(r));
    return !roles.length || roles.includes("FLEX") ? ["FLEX"] : roles;
  };
  const ordered = [...players].sort((a, b) => options(a).length - options(b).length);
  const visit = (i: number): boolean => {
    if (i === ordered.length) return true;
    const player = ordered[i];
    for (const role of options(player)) {
      if (role !== "FLEX" && counts[role] >= capacities[role]) continue;
      assigned[player.id] = role;
      if (role !== "FLEX") counts[role]++;
      if (visit(i + 1)) return true;
      if (role !== "FLEX") counts[role]--;
      delete assigned[player.id];
    }
    return false;
  };
  return visit(0) ? assigned : null;
}
