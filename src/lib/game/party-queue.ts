import type { QueueEntry } from "./queue";

/** A ready-check timeout must never put half of a party back in the queue. */
export function readyRequeue(entries: QueueEntry[], readyIds: string[], offline: ReadonlySet<string>) {
  const eligible = (entry: QueueEntry) => readyIds.includes(entry.playerId) && !offline.has(entry.playerId);
  return entries.filter(entry => {
    if (!eligible(entry)) return false;
    if (!entry.partyId) return true;
    const members = entries.filter(other => other.partyId === entry.partyId);
    return members.length === 2 && members.every(eligible);
  });
}
