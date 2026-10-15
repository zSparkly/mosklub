import { describe, expect, it } from "vitest";
import { RANKS, MAPS, mapInfo, rankImg, rankLabel } from "./game-data";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

describe("competitive maps", () => {
  it("has 17 distinct standard maps including Yggdrasill Path convoy", () => {
    expect(MAPS).toHaveLength(17);
    expect(new Set(MAPS.map(map => map.slug)).size).toBe(MAPS.length);
    expect(new Set(MAPS.map(map => map.name)).size).toBe(MAPS.length);
    expect(MAPS.some(map => map.slug === "royal-palace")).toBe(false);
    expect(MAPS.find(map => map.slug === "yggdrasill-path")).toMatchObject({name:"Yggdrasill Path",mode:"Convoy",image:"/maps/yggdrasill-path.webp"});
    expect(MAPS.map(map => map.slug)).toContain("lower-manhattan");
    expect(MAPS.map(map => map.slug)).toContain("thebes");
    expect(MAPS.map(map => map.slug)).not.toContain("empire-of-eternal-night");
    expect(MAPS.map(map => map.slug)).not.toContain("midtown-thebes");
  });
  it("has a local photograph for every eligible map", () => {
    for (const map of MAPS) expect(existsSync(resolve("public", map.image!.slice(1)))).toBe(true);
  });
  it("still resolves historic aliases without including them in draws", () => {
    expect(mapInfo("empire-of-eternal-night")?.slug).toBe("central-park");
    expect(mapInfo("midtown-thebes")?.slug).toBe("thebes");
  });
});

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
