import { describe, expect, it } from "vitest";
import { rankWeight, mmScore, splitTeams, PRO_MM_BONUS } from "./matchmaking";
import { matchDelta, quitPenalty } from "./elo";
import { fakeLookup, isValidMrId } from "./lookup";

describe("matchmaking", () => {
  it("peso do rank: 80/20 → 60/40 → 40/60", () => {
    expect(rankWeight(0)).toBeCloseTo(0.8);
    expect(rankWeight(5)).toBeCloseTo(0.6);
    expect(rankWeight(10)).toBeCloseTo(0.4);
    expect(rankWeight(50)).toBeCloseTo(0.4);
  });
  it("mmScore mistura rank e pontos", () => {
    expect(mmScore({ rankScore: 1200, points: 1000, matchesPlayed: 0 })).toBeCloseTo(1160);
  });
  it("acha divisão perfeita quando existe", () => {
    const ps = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, mm: (i + 1) * 100 }));
    const r = splitTeams(ps);
    expect(r.strengthA).toBeCloseTo(r.strengthB);
    expect(new Set([...r.A, ...r.B]).size).toBe(12);
    expect(r.A).toHaveLength(6);
  });
  it("exige 12", () => {
    expect(() => splitTeams([])).toThrow();
  });
  it("PRO adds matchmaking weight only once, regardless of other badges or placement matches", () => {
    for (const matchesPlayed of [0, 10, 50]) {
      const p = { rankScore: 1200, points: 1000, matchesPlayed };
      expect(mmScore({ ...p, tags: ["PRO", "PRO", "MSK"] })).toBe(mmScore(p) + PRO_MM_BONUS);
      expect(mmScore({ ...p, tags: ["MSK", "BETA_TESTER"] })).toBe(mmScore(p));
    }
  });
  it("distributes four equally rated PROs two per side", () => {
    const ps = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, mm: mmScore({ rankScore: 1200, points: 1000, matchesPlayed: 0, tags: i < 4 ? ["PRO"] : [] }) }));
    const r = splitTeams(ps);
    expect(r.A.filter(id => Number(id.slice(1)) < 4)).toHaveLength(2);
    expect(r.B.filter(id => Number(id.slice(1)) < 4)).toHaveLength(2);
    expect(r.strengthA).toBeCloseTo(r.strengthB);
  });
});

describe("elo", () => {
  it("equilibrado ±16", () => expect(matchDelta(1000, 1000)).toEqual({ win: 16, loss: -16 }));
  it("azarão ganha mais, favorito ganha menos", () => {
    expect(matchDelta(1000, 1200).win).toBeGreaterThan(16);
    expect(matchDelta(1200, 1000).win).toBeLessThan(16);
  });
  it("quit no lobby = 1,5x a derrota normal", () => expect(quitPenalty(1000, 1000)).toBe(-24));
});


describe("lookup falso", () => {
  it("valida ID", () => {
    expect(isValidMrId(" 123456789 ")).toBe(true);
    expect(isValidMrId("abc")).toBe(false);
    expect(isValidMrId("")).toBe(false);
  });
  it("determinístico por ID", () => expect(fakeLookup("123456789")).toEqual(fakeLookup("123456789")));
});
