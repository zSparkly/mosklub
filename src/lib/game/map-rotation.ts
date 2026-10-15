import { shuffled } from "./rng";

export type MapExposure = { id: string; playerIds: string[]; maps: string[] };

/** History is oldest-first. Never repeats the last slate when the pool permits. */
export function mapSlate(pool: readonly string[], players: readonly string[], history: readonly MapExposure[], seed: string) {
  const unique = [...new Set(pool)];
  const valid = history.filter(h => h.maps.length > 0);
  const previous = new Set(valid.at(-1)?.maps ?? []);
  const fresh = unique.filter(map => !previous.has(map));
  const candidates = fresh.length >= 3 ? fresh : unique;
  const scores = new Map(unique.map(map => [map, 0]));
  // The last three slates seen by each participant matter more than global usage.
  for (const pid of players) {
    const recent = valid.filter(h => h.playerIds.includes(pid)).slice(-3).reverse();
    for (let i = 0; i < recent.length; i++) for (const map of recent[i].maps) scores.set(map, (scores.get(map) ?? 0) + (3 - i) * 100);
  }
  for (const h of valid.slice(-10)) for (const map of h.maps) scores.set(map, (scores.get(map) ?? 0) + 1);
  // Random ties and independently shuffled display order: no positional bias.
  const choices = shuffled(candidates, `${seed}|rotation-pick`).sort((a, b) => scores.get(a)! - scores.get(b)!).slice(0, 3);
  return shuffled(choices, `${seed}|rotation-order`);
}
