import type { PointTx } from "./types";

export function applyMatch(txs: PointTx[], matchId: string, deltas: Record<string, number>, at: number): PointTx[] {
  if (txs.some((t) => t.matchId === matchId && t.type === "match")) return txs;
  return [
    ...txs,
    ...Object.entries(deltas).map(([playerId, amount]) => ({
      id: `${matchId}:${playerId}`,
      matchId,
      playerId,
      amount,
      type: "match" as const,
      at,
    })),
  ];
}

/** Estorna cada lançamento da partida que ainda não foi estornado. Rodar de novo não muda nada. */
export function reverseMatch(txs: PointTx[], matchId: string, at: number): PointTx[] {
  const done = new Set(txs.filter((t) => t.type === "reversal").map((t) => t.reversedTxId));
  const todo = txs.filter((t) => t.matchId === matchId && t.type === "match" && !done.has(t.id));
  return [
    ...txs,
    ...todo.map((t) => ({
      id: `${t.id}:rev`,
      matchId,
      playerId: t.playerId,
      amount: -t.amount,
      type: "reversal" as const,
      reversedTxId: t.id,
      at,
    })),
  ];
}

export const pointsOf = (txs: PointTx[], playerId: string, base = 1000) =>
  txs.reduce((s, t) => (t.playerId === playerId ? s + t.amount : s), base);
