import { describe, expect, it } from "vitest";
import { matchesPlayerSearch } from "./player-search";
import type { PublicPlayer } from "./game/types";

const player: PublicPlayer = {
  id: "player", name: "Kenzo", nickname: "Kenzo", officialName: "LYC Kenzo_o",
  mosklubId: "MSK-ZW5D5L7H", mrId: "1143695876", rank: "grandmaster",
  tags: [], playRole: "DPS", favoriteHeroes: [], inMd10: true,
};

describe("player search", () => {
  it.each(["Kenzo", "lyc kenzo", " msk-zw5d5l7h ", "ZW5D5", "1143695876", "114369", " "])("matches %s", (query) => {
    expect(matchesPlayerSearch(player, query)).toBe(true);
  });
  it("rejects unrelated identifiers", () => expect(matchesPlayerSearch(player, "MSK-OTHER")).toBe(false));
  it("handles missing optional identifiers", () => {
    expect(matchesPlayerSearch({ ...player, mosklubId: undefined, mrId: null }, "114369")).toBe(false);
  });
});
