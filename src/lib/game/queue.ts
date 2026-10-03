export interface QueueEntry {
  playerId: string;
  mm: number;
  joinedAt: number;
}

export const tolerance = (waitMs: number) => Math.min(50 + 10 * Math.floor(Math.max(waitMs, 0) / 1000), 800);

// ponytail: O(n² log n) por passo; tranquilo até alguns milhares na fila.
export function findMatch(queue: QueueEntry[], now: number): string[] | null {
  if (queue.length < 12) return null;
  for (const anchor of [...queue].sort((a, b) => a.joinedAt - b.joinedAt)) {
    const tol = tolerance(now - anchor.joinedAt);
    const near = queue
      .filter((e) => Math.abs(e.mm - anchor.mm) <= tol)
      .sort((a, b) => Math.abs(a.mm - anchor.mm) - Math.abs(b.mm - anchor.mm) || a.joinedAt - b.joinedAt);
    if (near.length >= 12) return near.slice(0, 12).map((e) => e.playerId);
  }
  return null;
}
