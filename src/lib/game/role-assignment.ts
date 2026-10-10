/** Assign exactly one selected role; FLEX consumes no limited slot. */
export function assignRoles(players: { id: string; playRoles?: string[] }[], limit = 3): Record<string, string> | null {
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
      if (role !== "FLEX" && counts[role] >= limit) continue;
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
