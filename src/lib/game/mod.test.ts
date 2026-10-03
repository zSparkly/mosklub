import { expect, it } from "vitest";
import { parsePlayerPatch } from "./mod";

it("patch de jogador só aceita tag, rank e ban válidos", () => {
  expect(parsePlayerPatch({ tags: ["PRO", "MSK", "PRO"], rank: "eternity", bannedUntil: "2026-12-01" })).toEqual({
    tags: ["PRO", "MSK"],
    rank: "eternity",
    rankScore: 1300,
    bannedUntil: new Date("2026-12-01"),
  });
  expect(parsePlayerPatch({ tags: ["ADMIN"] })).toEqual({ tags: [] });
  expect(parsePlayerPatch({ rank: "lenda", bannedUntil: "ontem" })).toEqual({});
  expect(parsePlayerPatch({ bannedUntil: null })).toEqual({ bannedUntil: null });
});
