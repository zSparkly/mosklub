import { describe, expect, it } from "vitest";
import { MAPS } from "@/lib/game-data";
import { shuffled } from "./rng";

describe("map draw", () => {
  const maps = MAPS.map(map => map.slug);
  it("is replayable, does not mutate the pool, and draws without replacement", () => {
    const pool = [...maps];
    const draw = shuffled(pool, "match|maps-v2");
    expect(draw).toEqual(shuffled(pool, "match|maps-v2"));
    expect(pool).toEqual(maps);
    expect(new Set(draw).size).toBe(maps.length);
    expect(new Set(draw.slice(0, 3)).size).toBe(3);
  });
  it("gives every map comparable exposure over many independent match seeds", () => {
    const counts = Object.fromEntries(maps.map(map => [map, 0]));
    const rounds = 10_000;
    for (let i = 0; i < rounds; i++) {
      for (const map of shuffled(maps, `match-${i}|maps-v2`).slice(0, 3)) counts[map]++;
    }
    const expected = rounds * 3 / maps.length;
    for (const n of Object.values(counts)) {
      expect(n).toBeGreaterThan(expected * 0.9);
      expect(n).toBeLessThan(expected * 1.1);
    }
  });
});
