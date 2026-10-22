import { expect, it } from "vitest";
import { parseOnboarding } from "./onboarding";

it("valida ID, função e o modo manual", () => {
  expect(parseOnboarding({ mrId: " 123456789 ", playRole: "HITSCAN_DPS" })).toEqual({ mrId: "123456789", playRole: "HITSCAN_DPS", nickname: null, manual: null });
  expect(parseOnboarding({mrId:"123456789",playRole:"FLEX"})).toBeNull();
  expect(parseOnboarding({ mrId: "abc", playRole: "DPS" })).toBeNull();
  expect(parseOnboarding({ mrId: "123456789", playRole: "MAGO" })).toBeNull();
  expect(parseOnboarding(null)).toBeNull();
  expect(parseOnboarding({ mrId: "123456789", playRole: "SUP", name: "Shuuw", rank: "eternity", nickname: "x".repeat(40) })).toEqual({
    mrId: "123456789",
    playRole: "SUP",
    nickname: "x".repeat(24),
    manual: { name: "Shuuw", rank: "eternity" },
  });
  expect(parseOnboarding({ mrId: "123456789", playRole: "SUP", name: "Shuuw", rank: "lenda" })!.manual).toBeNull();
});
