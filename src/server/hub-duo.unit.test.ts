import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import type { LiveState } from "@/lib/game/types";
import { READY_MS } from "@/lib/game/match";
import { Hub, type DuoState } from "./hub";
import { pointsOf } from "@/lib/db/ledger";

vi.mock("@/lib/db/queries", () => ({ currentSeason: async () => ({ id: 1 }), toPublic: (p: unknown) => p }));
vi.mock("@/lib/db/ledger", () => ({ pointsOf: vi.fn(async () => 0), recordCompletion: async () => {}, applyQuitPenalty: vi.fn(async () => 1) }));
vi.mock("@/lib/db/matches", () => ({ insertMatch: async () => {}, saveMatch: async () => {}, loadActive: async () => [] }));

async function lobby() {
  const players = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, playRoles:["MAIN_TANK","OFF_TANK","HITSCAN_DPS","FLEX_DPS","SUP"], rankScore: 1100, matchesPlayed: 0, bannedUntil: null, cooldownUntil: null }));
  const states = new Map<string, LiveState>();
  const duos = new Map<string, DuoState>();
  const db = {
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({ $executeRaw: async () => 1, player: { updateMany: async () => ({ count: 1 }) } }),
    $executeRaw: vi.fn(async () => 2),
    player: { findMany: async () => players.slice(0, 2), findUniqueOrThrow: async ({ where }: { where: { id: string } }) => players.find(p => p.id === where.id), updateMany: async () => ({ count: 1 }) },
    friendship: { findUnique: async () => ({ status: "ACCEPTED" }) },
  } as unknown as PrismaClient;
  const hub = new Hub(db, (pid, event, payload) => { if (event === "state") states.set(pid, payload as LiveState); if (event === "duo") duos.set(pid, payload as DuoState); });
  hub.setOnline("p0", true); hub.setOnline("p1", true);
  expect(await hub.duoInvite("p0", "p1", 1000)).toBeNull();
  expect(hub.duoCancel("p2")).toBe("not_invited");
  expect(duos.get("p1")?.incoming?.fromId).toBe("p0");
  expect(hub.duoCancel("p0")).toBeNull();
  expect(duos.get("p0")?.outgoing).toBeNull();
  expect(duos.get("p1")?.incoming).toBeNull();
  expect(await hub.duoAccept("p1", 1000)).toBe("not_invited");
  expect(await hub.duoInvite("p0", "p1", 1000)).toBeNull();
  expect(await hub.duoAccept("p1", 1000)).toBeNull();
  expect(hub.duoCancel("p0")).toBe("not_invited");
  expect(duos.get("p0")?.party).not.toBeNull();
  expect(await hub.join("p0", 1000)).toBeNull();
  expect(states.get("p0")?.queue).not.toBeNull();
  expect(states.get("p1")?.queue).not.toBeNull();
  expect(await hub.unlinkDiscord("p0")).toBe("busy");
  for (const p of players.slice(2)) expect(await hub.join(p.id, 1000)).toBeNull();
  await hub.step(2000);
  expect(hub.current("p0")?.id).toBe(hub.current("p1")?.id);
  const match = hub.current("p0")!;
  expect(await hub.unlinkDiscord("p0")).toBe("busy");
  expect(Object.values(match.teams).some(team => team.includes("p0") && team.includes("p1"))).toBe(true);
  return { hub, states, duos, db };
}

it("limits invitations, acceptance and existing duo queueing to 250 platform points", async () => {
  let gap = 251;
  vi.mocked(pointsOf).mockImplementation(async (_db, _season, id) => id === "p0" ? 1000 : 1000 + gap);
  const states = new Map<string, LiveState>();
  const players = ["p0", "p1"].map(id => ({id,playRoles:["SUP"],rankScore:1100,matchesPlayed:10,bannedUntil:null,cooldownUntil:null}));
  const db = { $executeRaw:vi.fn(async()=>2), friendship:{findUnique:async()=>({status:"ACCEPTED"})}, player:{findMany:async()=>players} } as unknown as PrismaClient;
  const hub = new Hub(db,(pid,event,payload)=>{if(event==="state")states.set(pid,payload as LiveState);});
  hub.setOnline("p0",true); hub.setOnline("p1",true);
  try {
    expect(await hub.duoInvite("p0","p1",1000)).toBe("duo_points_gap");
    gap = 250;
    expect(await hub.duoInvite("p0","p1",1000)).toBeNull();
    gap = 251;
    expect(await hub.duoAccept("p1",1000)).toBe("duo_points_gap");
    expect(db.$executeRaw).not.toHaveBeenCalled();
    gap = -250;
    expect(await hub.duoInvite("p0","p1",1000)).toBeNull();
    expect(await hub.duoAccept("p1",1000)).toBeNull();
    gap = -251;
    expect(await hub.join("p0",1000)).toBe("duo_points_gap");
    expect(states.get("p0")?.queue ?? null).toBeNull();
    expect(states.get("p1")?.queue ?? null).toBeNull();
    gap = 250;
    expect(await hub.join("p0",1000)).toBeNull();
    expect(states.get("p0")?.queue).not.toBeNull();
    expect(states.get("p1")?.queue).not.toBeNull();
  } finally { vi.mocked(pointsOf).mockImplementation(async()=>0); }
});

it("a partial Duo confirmation never requeues either member in the real Hub flow", async () => {
  const { hub, states } = await lobby();
  for (let i = 0; i < 11; i++) if (i !== 1) hub.accept(`p${i}`, 2100);
  await hub.step(2000 + READY_MS + 1); await hub.flush();
  expect(states.get("p0")?.queue).toBeNull();
  expect(states.get("p1")?.queue).toBeNull();
  expect(states.get("p2")?.queue).not.toBeNull();
});

it("resets the ready-check penalty preview to five minutes after 24h without restarting", async () => {
  const {hub,states} = await lobby();
  const at = 2000 + READY_MS + 1;
  await hub.step(at); await hub.flush();
  hub.push("p0",at);
  expect(states.get("p0")?.me.nextPenaltyMs).toBe(15*60000);
  hub.push("p0",at+86400000);
  expect(states.get("p0")?.me.nextPenaltyMs).toBe(5*60000);
});

it("blocks reverification during an active match and requires staff permission",async()=>{
  const {hub,db}=await lobby();
  const lookup=vi.fn(async()=>({role:"MOD"}));
  Object.assign(db.player,{findUnique:lookup});
  expect(await hub.reverify("mod","p0","Registration error",3000)).toBe("busy");
  lookup.mockResolvedValue({role:"PLAYER"});
  expect(await hub.reverify("ordinary","p0","Registration error",3000)).toBe("forbidden");
});

it("rejects solo and duo queue entry while verification is pending",async()=>{
  const players=["p0","p1"].map(id=>({id,playRoles:["SUP"],rankScore:1000,verificationStatus:"APPROVED",matchesPlayed:0,bannedUntil:null,cooldownUntil:null}));
  const db={$executeRaw:async()=>2,friendship:{findUnique:async()=>({status:"ACCEPTED"})},player:{findMany:async()=>players,findUniqueOrThrow:async()=>players[0]}} as unknown as PrismaClient;
  const hub=new Hub(db,()=>{});
  hub.setOnline("p0",true);hub.setOnline("p1",true);
  players[0].verificationStatus="PENDING";
  expect(await hub.join("p0",1000)).toBe("verification_required");
  await hub.duoInvite("p0","p1",1000);await hub.duoAccept("p1",1000);
  expect(await hub.join("p1",1000)).toBe("verification_required");
});

it("rejects legacy roles for both solo and either duo member",async()=>{
  const players=["p0","p1"].map(id=>({id,playRoles:["FLEX"],rankScore:1000,matchesPlayed:0,bannedUntil:null,cooldownUntil:null}));
  const db={$executeRaw:async()=>2,friendship:{findUnique:async()=>({status:"ACCEPTED"})},player:{findMany:async()=>players,findUniqueOrThrow:async()=>players[0]}} as unknown as PrismaClient;
  const hub=new Hub(db,()=>{});hub.setOnline("p0",true);hub.setOnline("p1",true);
  expect(await hub.join("p0",1000)).toBe("roles_required");
  await hub.duoInvite("p0","p1",1000);await hub.duoAccept("p1",1000);
  players[0].playRoles=["MAIN_TANK"];
  expect(await hub.join("p0",1000)).toBe("roles_required");
  expect(hub.current("p0")).toBeUndefined();
});

it("a confirmed Duo requeues together when another player misses confirmation", async () => {
  const { hub, states } = await lobby();
  for (let i = 0; i < 11; i++) hub.accept(`p${i}`, 2100);
  await hub.step(2000 + READY_MS + 1); await hub.flush();
  expect(states.get("p0")?.queue).not.toBeNull();
  expect(states.get("p1")?.queue).not.toBeNull();
});

it("keeps a Duo across disconnects and cancellation until a member explicitly leaves", async () => {
  const {hub, duos, db} = await lobby();
  const party = duos.get("p0")?.party;
  hub.duoDisconnect("p0");
  expect(duos.get("p1")?.party).toEqual(party);
  await hub.step(2000 + READY_MS + 1); await hub.flush();
  hub.pushDuo("p0");
  expect(duos.get("p0")?.party).toEqual(party);
  expect(await hub.duoLeave("p0")).toBeNull();
  expect(duos.get("p1")?.party).toBeNull();
  expect(db.$executeRaw).toHaveBeenCalledTimes(2);
});

it("restores saved Duo membership when the game server boots", async () => {
  const party = {id: "saved", leaderId: "p0", memberIds: ["p0", "p1"], createdAt: 1000};
  const db = { $queryRaw: async () => [{state: party}], match: {findMany: async () => []}, player: {findMany: async () => []} } as unknown as PrismaClient;
  const duos = new Map<string, DuoState>();
  const hub = new Hub(db, (pid, event, payload) => {if (event === "duo") duos.set(pid, payload as DuoState);});
  await hub.boot(); hub.pushDuo("p0"); hub.pushDuo("p1");
  expect(duos.get("p0")?.party).toEqual(party);
  expect(duos.get("p1")?.party).toEqual(party);
});

it("moderation cancels an ongoing match for everyone and penalizes only the selected quitter once", async () => {
  const { hub, states, db } = await lobby();
  db.player.findUnique = vi.fn(async () => ({ role: "ADMIN" })) as never;
  const m = hub.current("p0")!;
  m.status = "IN_PROGRESS";
  expect(await hub.moderateAbandonment("admin", m.id, "outsider", 3000)).toBe("not_allowed");
  expect(await hub.moderateAbandonment("admin", m.id, "p2", 3000)).toBeNull();
  for (const pid of m.playerIds) {
    expect(hub.current(pid)).toBeUndefined();
    expect(states.get(pid)?.match?.status).toBe("CANCELLED");
    expect(states.get(pid)?.match?.cancellationReason).toContain("abandonou a partida em andamento");
  }
  expect(Object.keys(states.get("p0")!.match!.deltas!)).toEqual(["p2"]);
  expect(await hub.moderateAbandonment("admin", m.id, "p2", 3001)).toBe("not_allowed");
});

it("a regular player cannot use the moderation abandonment action", async () => {
  const { hub, db } = await lobby();
  db.player.findUnique = vi.fn(async () => ({ role: "PLAYER" })) as never;
  const m = hub.current("p0")!;
  m.status = "IN_PROGRESS";
  expect(await hub.moderateAbandonment("p0", m.id, "p2", 3000)).toBe("forbidden");
  expect(hub.current("p0")?.status).toBe("IN_PROGRESS");
});
