export const K = 32;

export const expected = (own: number, opp: number) => 1 / (1 + 10 ** ((opp - own) / 400));

/** Delta do vencedor (positivo) e do perdedor (negativo, mesmo módulo). */
export function matchDelta(winner: number, loser: number, k = K) {
  const gain = Math.round(k * (1 - expected(winner, loser)));
  return { win: gain, loss: -gain };
}

/** Quit no lobby: 1,5x a derrota normal do time de quem saiu. */
export const quitPenalty = (own: number, opp: number, k = K) => -Math.round(1.5 * k * expected(own, opp));
