import { describe, expect, it } from "vitest";
import { findMatch, pairKey, type QueueEntry } from "./queue";
import { readyRequeue } from "./party-queue";
import { splitTeams } from "./matchmaking";
import { assignRoles, compositionPenalty } from "./role-assignment";

const players = (count: number): QueueEntry[] => Array.from({ length: count }, (_, i) => ({ playerId: `p${i}`, mm: 1100, rankScore: 1100, joinedAt: i }));
const duo = (entries: QueueEntry[]) => entries.map((entry, i) => i < 2 ? { ...entry, partyId: "duo" } : entry);
const history = () => {
  const history = new Map<string, number>();
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) history.set(pairKey(`p${i}`, `p${j}`), 1);
  return history;
};

describe("queue rotation", () => {
  it("selects confirmed requeued players ahead of ordinary older or closer players", () => {
    const queue = players(13);
    queue[12] = {...queue[12], priorityAt: 500, mm: 1150};
    expect(findMatch(queue, 1000)).toContain("p12");
    const many = players(16).map((p,i)=>i>=5?{...p,priorityAt:500,mm:1150}:p);
    const picked = findMatch(many,1000,history())!;
    expect(many.filter(p=>p.priorityAt!==undefined).every(p=>picked.includes(p.playerId))).toBe(true);
  });
  it("keeps priority Duos together and does not override hard rank limits", () => {
    const queue = duo(players(14));
    queue[0].priorityAt = 500;queue[1].priorityAt = 500;
    const picked = findMatch(queue,1000,history())!;
    expect(picked).toContain("p0");expect(picked).toContain("p1");
    const incompatible = players(13);
    incompatible[12] = {...incompatible[12],priorityAt:500,rankScore:500,mm:500};
    expect(findMatch(incompatible,1000)).not.toContain("p12");
  });
  it("keeps a priority DPS when the role cap requires excluding another DPS", () => {
    const queue = players(13).map((p,i)=>({...p,playRoles:[i<5?"DPS":"FLEX"],...(i===4?{priorityAt:500}:{})}));
    const picked = findMatch(queue,1000)!;
    expect(picked).toHaveLength(12);
    expect(picked).toContain("p4");
    expect(picked.filter(id=>Number(id.slice(1))<5)).toHaveLength(4);
  });
  it("holds the last cohort indefinitely until different players queue", () => {
    const last = [players(12).map(p => p.playerId)];
    expect(findMatch(players(12), 1000, history(), last)).toBeNull();
    expect(findMatch(players(12), 86_400_000, history(), last)).toBeNull();
    expect(findMatch(players(13), 1000, history(), last)).toContain("p12");
  });
  it("allows the first lobby and does not block an older cohort after members played elsewhere", () => {
    expect(findMatch(players(12), 1000)).toHaveLength(12);
    const last = [players(12).map(p => p.playerId), ["p0", ...players(11).map(p => `new-${p.playerId}`)]];
    expect(findMatch(players(12), 1000, history(), last)).toHaveLength(12);
  });
  it("rotates players even with only thirteen available", () => {
    expect(findMatch(players(13), 1000, history())).toContain("p12");
  });
  it("prefers a fresh lobby above 24 players and retains the oldest anchor", () => {
    const chosen = findMatch(players(25), 1000, history())!;
    expect(chosen).toHaveLength(12);
    expect(chosen).toContain("p0");
    // Split the previous 12-player lobby between fresh lobbies instead of
    // leaving the other eleven together in the remainder of the queue.
    expect(chosen.filter(id => Number(id.slice(1)) < 12)).toHaveLength(6);
  });
  it("does not prohibit matches when every possible pairing is a repeat", () => {
    const queue = players(25);
    const repeats = new Map<string, number>();
    for (const a of queue) for (const b of queue) repeats.set(pairKey(a.playerId, b.playerId), 3);
    expect(findMatch(queue, 1000, repeats)).toHaveLength(12);
  });
  it("preserves rank restrictions with rotation enabled", () => {
    const queue = players(25).map((p, i) => ({ ...p, rankScore: i < 11 ? 1400 : 900 }));
    const chosen = findMatch(queue, 1000, history())!;
    expect(chosen.every(id => queue.find(p => p.playerId === id)!.rankScore === 900)).toBe(true);
  });
  it("never separates a duo during rotation", () => {
    const chosen = findMatch(duo(players(25)), 1000, history())!;
    expect(chosen).toHaveLength(12);
    expect(chosen).toContain("p0");
    expect(chosen).toContain("p1");
  });
});

describe("role limits", () => {
  it("requires two tanks and at least two supports", () => {
    for (const [tank, sup, dps] of [[2,2,2], [2,3,1], [2,4,0]]) {
      const roles = [...Array(tank).fill("TANK"), ...Array(sup).fill("SUP"), ...Array(dps).fill("DPS")];
      const assigned = assignRoles(roles.map((role, i) => ({id: String(i), playRoles: [role]})))!;
      expect(assigned).not.toBeNull();
      expect(Object.values(assigned).filter(r=>r==="SUP")).toHaveLength(sup);
    }
  });
  it("assigns a two-role player to DPS when three SUP slots are occupied", () => {
    const team = Array.from({length: 3}, (_, i) => ({id: `s${i}`, playRoles: ["SUP"]}));
    expect(assignRoles([...team, {id: "dual", playRoles: ["SUP", "DPS"]}])?.dual).toBe("HITSCAN_DPS");
  });
  it("rejects seven DPS-only players, but allows unlimited FLEX", () => {
    const queue = players(12).map((p, i) => ({...p, playRoles: [i < 7 ? "DPS" : "FLEX"]}));
    expect(findMatch(queue, 1000)).toBeNull();
    expect(findMatch(players(12).map(p => ({...p, playRoles: ["FLEX"]})), 1000)).toHaveLength(12);
  });
  it("selects an alternative player instead of blocking behind excessive DPS", () => {
    const queue = players(13).map((p, i) => ({...p, playRoles: [i < 5 ? "DPS" : "FLEX"]}));
    const ids = findMatch(queue, 1000)!;
    expect(ids).toHaveLength(12);
    const split = splitTeams(ids.map(id => {const p = queue.find(p => p.playerId === id)!; return {id, mm:p.mm, playRoles:p.playRoles};}));
    for (const team of [split.A, split.B]) expect(team.filter(id => split.assignedRoles?.[id] === "DPS").length).toBeLessThanOrEqual(3);
  });
});

describe("duo integrity", () => {
  it("does not match an orphan party member", () => {
    const queue = players(12).map((p, i) => i === 0 ? { ...p, partyId: "orphan" } : p);
    expect(findMatch(queue, 1000)).toBeNull();
  });
  it("OAA and Grandmaster can enter only together after the rank window expands", () => {
    const queue = duo(players(12));
    queue[0].rankScore = 1400;
    queue[1].rankScore = 1100;
    expect(findMatch(queue, 1000)).toBeNull();
    expect(findMatch(queue, 360_001)).toHaveLength(12);
  });
  it("does not requeue either member when one misses the ready check", () => {
    const queue = duo(players(12));
    const ready = queue.slice(1).map(p => p.playerId);
    const chosen = readyRequeue(queue, ready, new Set()).map(p => p.playerId);
    expect(chosen).not.toContain("p0");
    expect(chosen).not.toContain("p1");
    expect(chosen).toHaveLength(10);
  });
  it("does not requeue either member when one is offline", () => {
    const queue = duo(players(12));
    const chosen = readyRequeue(queue, queue.map(p => p.playerId), new Set(["p1"]));
    expect(chosen.some(p => p.partyId)).toBe(false);
  });
  it("requeues both members together when both confirmed and are online", () => {
    const queue = duo(players(12));
    expect(readyRequeue(queue, queue.map(p => p.playerId), new Set())).toEqual(queue);
  });
});
