import { expect, it } from "vitest";
import { SEASON_ENDS, seasonRemaining } from "./season-schedule";
it("announces Nov 9 at 20:00 Brasília only for season 1", () => {
  expect(new Date(SEASON_ENDS[1]).toISOString()).toBe("2026-11-09T23:00:00.000Z");
  expect(SEASON_ENDS[2]).toBeUndefined();
});
it("counts days, hours, minutes and seconds without going negative", () => {
  expect(seasonRemaining(SEASON_ENDS[1], SEASON_ENDS[1] - 90061000)).toEqual({days:1,hours:1,minutes:1,seconds:1});
  expect(seasonRemaining(SEASON_ENDS[1], SEASON_ENDS[1])).toEqual({days:0,hours:0,minutes:0,seconds:0});
  expect(seasonRemaining(SEASON_ENDS[1], SEASON_ENDS[1]+1)).toEqual({days:0,hours:0,minutes:0,seconds:0});
});
