import { describe, expect, it } from "vitest";
import { RANKS, rankImg, rankLabel } from "./game-data";

describe("rank display", () => {
  it("preserves all competitive ranks", () => {
    for (const rank of RANKS) {
      expect(rankLabel(rank.slug)).toBe(rank.label);
      expect(rankImg(rank.slug)).toBe(`/ranks/${rank.slug}.webp`);
    }
  });

  it.each(["UNVERIFIED", "unverified", "unknown-rank", "", null, undefined])(
    "renders %s without crashing or displaying a competitive rank",
    (rank) => {
      expect(rankLabel(rank)).toBe("Não verificado");
      expect(rankImg(rank)).toBe("/ranks/unverified.svg");
    },
  );
});
