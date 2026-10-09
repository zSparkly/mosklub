import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { LiveState } from "@/lib/game/types";
import { READY_MS } from "@/lib/game/match";
import { Hub } from "./hub";

vi.mock("@/lib/db/queries", () => ({ currentSeason: async () => ({ id: 1 }), toPublic: (p: unknown) => p }));
vi.mock("@/lib/db/ledger", () => ({ pointsOf: async () => 0, recordCompletion: async () => {} }));
vi.mock("@/lib/db/matches", () => ({ insertMatch: async () => {}, saveMatch: async () => {}, loadActive: async () => [] }));

async function lobby() {
  const players = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, rankScore: 1100, matchesPlayed: 0, bannedUntil: null, cooldownUntil: null }));
  const states = new Map<string, LiveState>();
  const db = {
    player: { findMany: async () => players.slice(0, 2), findUniqueOrThrow: async ({ where }: { where: { id: string } }) => players.find(p => p.id === where.id), updateMany: async () => ({ count: 1 }) },
    friendship: { findUnique: async () => ({ status: "ACCEPTED" }) },
  } as unknown as PrismaClient;
  const hub = new Hub(db, (pid, event, payload) => { if (event === "state") states.set(pid, payload as LiveState); });
  hub.setOnline("p0", true); hub.setOnline("p1", true);
  expect(await hub.duoInvite("p0", "p1", 1000)).toBeNull();
  expect(await hub.duoAccept("p1", 1000)).toBeNull();
  expect(await hub.join("p0", 1000)).toBeNull();
  expect(states.get("p0")?.queue).not.toBeNull();
  expect(states.get("p1")?.queue).not.toBeNull();
  for (const p of players.slice(2)) expect(await hub.join(p.id, 1000)).toBeNull();
  await hub.step(2000);
  expect(hub.current("p0")?.id).toBe(hub.current("p1")?.id);
  const match = hub.current("p0")!;
  expect(Object.values(match.teams).some(team => team.includes("p0") && team.includes("p1"))).toBe(true);
  return { hub, states };
}

it("a partial Duo confirmation never requeues either member in the real Hub flow", async () => {
  const { hub, states } = await lobby();
  for (let i = 0; i < 11; i++) if (i !== 1) hub.accept(`p${i}`, 2100);
  await hub.step(2000 + READY_MS + 1); await hub.flush();
  expect(states.get("p0")?.queue).toBeNull();
  expect(states.get("p1")?.queue).toBeNull();
  expect(states.get("p2")?.queue).not.toBeNull();
});

it("a confirmed Duo requeues together when another player misses confirmation", async () => {
  const { hub, states } = await lobby();
  for (let i = 0; i < 11; i++) hub.accept(`p${i}`, 2100);
  await hub.step(2000 + READY_MS + 1); await hub.flush();
  expect(states.get("p0")?.queue).not.toBeNull();
  expect(states.get("p1")?.queue).not.toBeNull();
});
