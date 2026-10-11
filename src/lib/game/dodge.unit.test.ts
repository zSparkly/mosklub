import { expect, it } from "vitest";
import { canDodge, dodgeCost, sanctionMs, DODGE_MS } from "./dodge";
import { createMatch, accept } from "./match";
const players = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, mm: 1000, points: 1000 }));
it("opens exactly four minutes when chat becomes available, not at ready check", () => {
  let m = createMatch("window", 1, 1000, players);
  expect(canDodge(m, "p0", 1001)).toBe(false);
  for (const p of players) m = accept(m, 2000, p.id);
  expect(m.dodgeDeadline).toBe(2000 + DODGE_MS);
  expect(canDodge(m, "p0", m.dodgeDeadline! - 1)).toBe(true);
  expect(canDodge(m, "p0", m.dodgeDeadline!)).toBe(false);
  expect(canDodge(m, "outsider", 2001)).toBe(false);
  expect(canDodge({ ...m, status: "CANCELLED" }, "p0", 2001)).toBe(false);
  expect(dodgeCost(m, "p0")).toBe(-30);
});
it("escalates from five minutes to a maximum of 24 hours", () => {
  expect(Array.from({ length: 9 }, (_, i) => sanctionMs(i) / 60000)).toEqual([5,15,30,60,180,360,720,1440,1440]);
});
