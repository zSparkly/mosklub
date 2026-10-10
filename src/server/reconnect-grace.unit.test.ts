import { afterEach, expect, it, vi } from "vitest";
import { ReconnectGrace } from "./reconnect-grace";
import { RequestLimiter } from "@/lib/request-limiter";

it("limits account traffic across calls and resets after the window", () => {
  const limiter = new RequestLimiter(2, 1000);
  expect(limiter.allow("p0", 0)).toBe(true);
  expect(limiter.allow("p0", 1)).toBe(true);
  expect(limiter.allow("p0", 2)).toBe(false);
  expect(limiter.allow("p1", 2)).toBe(true);
  expect(limiter.allow("p0", 1000)).toBe(true);
});

afterEach(() => vi.useRealTimers());

it("preserves party and queue when refreshing and reconnecting", () => {
  vi.useFakeTimers();
  const grace = new ReconnectGrace();
  const cleanup = vi.fn();
  grace.disconnected("player", cleanup);
  vi.advanceTimersByTime(30_000);
  grace.connected("player");
  vi.advanceTimersByTime(120_000);
  expect(cleanup).not.toHaveBeenCalled();
});

it("cleans up a player who stays disconnected after the grace period", () => {
  vi.useFakeTimers();
  const grace = new ReconnectGrace();
  const cleanup = vi.fn();
  grace.disconnected("player", cleanup);
  vi.advanceTimersByTime(59_999);
  expect(cleanup).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(cleanup).toHaveBeenCalledOnce();
});

it("does not let an older disconnection clear a new session", () => {
  vi.useFakeTimers();
  const grace = new ReconnectGrace();
  const cleanup = vi.fn();
  grace.disconnected("player", cleanup);
  vi.advanceTimersByTime(40_000);
  grace.connected("player");
  grace.disconnected("player", cleanup);
  vi.advanceTimersByTime(20_000);
  expect(cleanup).not.toHaveBeenCalled();
  grace.connected("player");
  vi.advanceTimersByTime(60_000);
  expect(cleanup).not.toHaveBeenCalled();
});
