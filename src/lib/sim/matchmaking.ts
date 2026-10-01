/** Peso do Rank Score: 0.8 com 0 partidas, cai 0.04 por partida, trava em 0.4 a partir de 10. */
export const rankWeight = (matchesPlayed: number) => 0.8 - 0.04 * Math.min(Math.max(matchesPlayed, 0), 10);

export function mmScore(p: { rankScore: number; points: number; matchesPlayed: number }): number {
  const w = rankWeight(p.matchesPlayed);
  return w * p.rankScore + (1 - w) * p.points;
}

export interface Split {
  A: string[];
  B: string[];
  strengthA: number;
  strengthB: number;
}

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Testa as 462 divisões 6x6 (jogador 0 fixo no A). Custo: diferença de média + 0.1 × diferença dos extremos. */
export function splitTeams(players: { id: string; mm: number }[]): Split {
  if (players.length !== 12) throw new Error("splitTeams precisa de 12 jogadores");
  const rest = players.slice(1);
  let best: Split = { A: [], B: [], strengthA: 0, strengthB: 0 };
  let bestCost = Infinity;
  const pick = (start: number, chosen: number[]) => {
    if (chosen.length === 5) {
      const inA = new Set(chosen);
      const A = [players[0], ...chosen.map((i) => rest[i])];
      const B = rest.filter((_, i) => !inA.has(i));
      const a = A.map((p) => p.mm);
      const b = B.map((p) => p.mm);
      const cost =
        Math.abs(avg(a) - avg(b)) +
        0.1 * (Math.abs(Math.max(...a) - Math.max(...b)) + Math.abs(Math.min(...a) - Math.min(...b)));
      if (cost < bestCost) {
        bestCost = cost;
        best = { A: A.map((p) => p.id), B: B.map((p) => p.id), strengthA: avg(a), strengthB: avg(b) };
      }
      return;
    }
    for (let i = start; i < rest.length; i++) pick(i + 1, [...chosen, i]);
  };
  pick(0, []);
  return best;
}
