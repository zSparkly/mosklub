export const K = 32;

export const expected = (own: number, opp: number) => 1 / (1 + 10 ** ((opp - own) / 400));

/** Delta do vencedor (positivo) e do perdedor (negativo, mesmo módulo). */
export function matchDelta(winner: number, loser: number, k = K) {
  const gain = Math.round(k * (1 - expected(winner, loser)));
  return { win: gain, loss: -gain };
}

/** Team difficulty frozen at matchmaking, including rank, points and PRO weight.
 * Equal teams: 20; underdog victories: up to 27; favorites: at least 15.
 * Symmetric transfer avoids creating points through repeated uneven matches.
 */
export function teamDifficultyDelta(winner: number, loser: number) {
  const gain = Math.max(15, Math.min(27, Math.round(40 * (1 - expected(winner, loser)))));
  return { win: gain, loss: -gain };
}

/** Elo individual relativo à média de pontos dos 12 jogadores, congelada ao formar a partida. */
export function individualDelta(points: number, average: number, won: boolean, k = K) {
  const probability = expected(points, average);
  const magnitude = Math.max(15, Math.min(won ? 27 : k - 1, Math.round(k * (won ? 1 - probability : probability))));
  return won ? magnitude : -magnitude;
}

/** Quit no lobby: 1,5x a derrota normal do time de quem saiu. */
export const quitPenalty = (own: number, opp: number, k = K) => -Math.round(1.5 * k * expected(own, opp));
