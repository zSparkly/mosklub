import { describe, expect, it } from "vitest";
import * as E from "./engine";
import { pointsOf } from "./ledger";

const T0 = 1_700_000_000_000;
const ME = E.USER_ID;

const onboarded = () =>
  E.onboard(E.createInitialState(42, T0), T0, {
    name: "Patrick",
    mrId: "123456789",
    role: "FLEX",
    rank: "diamond",
    rankScore: 1000,
  });
const inReady = () => E.tick(E.forceMatch(E.joinQueue(onboarded(), T0), T0), T0);
const inVeto = () => E.tick(E.acceptReady(inReady(), T0 + 1), T0 + 21_000);

function vetoAll(s: E.DemoState, t: number) {
  for (let i = 0; i < 2; i++) {
    const m = E.currentMatch(s)!;
    if (m.status !== "MAP_VETO") break;
    const left = m.maps.filter((x) => !m.vetoes.some((v) => v.map === x));
    s = E.vetoMap(s, t, left[0]);
    t += 5_000;
    s = E.tick(s, t);
  }
  return { s, t };
}

function inProgress() {
  const { s, t } = vetoAll(inVeto(), T0 + 22_000);
  return { s: E.tick(s, t + 10_000), t: t + 10_000 };
}

describe("ready check", () => {
  it("abre com 12 jogadores, 60s, times 6x6", () => {
    const m = E.currentMatch(inReady())!;
    expect(m.status).toBe("READY_CHECK");
    expect(m.playerIds).toHaveLength(12);
    expect(m.playerIds).toContain(ME);
    expect(m.readyDeadline).toBe(T0 + 60_000);
    expect(new Set([...m.teams.A, ...m.teams.B]).size).toBe(12);
  });

  it("12/12 vai pro veto com 3 mapas", () => {
    const m = E.currentMatch(inVeto())!;
    expect(m.status).toBe("MAP_VETO");
    expect(m.maps).toHaveLength(3);
  });

  it("timeout sem o user: cancela e aplica cooldown", () => {
    const s = E.tick(inReady(), T0 + 60_001);
    expect(s.currentMatchId).toBeNull();
    expect(s.cooldownUntil).toBe(T0 + 60_001 + 300_000);
    expect(E.joinQueue(s, T0 + 120_000).queue).toBeNull();
    expect(E.joinQueue(s, T0 + 360_002).queue).not.toBeNull();
  });

  it("bot recusa e o user confirmou: volta pra fila sem cooldown", () => {
    let s = E.setFlag(onboarded(), T0, "simulateDecline", true);
    s = E.tick(E.forceMatch(E.joinQueue(s, T0), T0), T0);
    s = E.tick(E.acceptReady(s, T0 + 1), T0 + 60_001);
    expect(s.currentMatchId).toBeNull();
    expect(s.queue).not.toBeNull();
    expect(s.cooldownUntil).toBe(0);
  });
});

describe("F5", () => {
  it("tick é idempotente e sobrevive a JSON", () => {
    const s = inReady();
    const t = T0 + 9_000;
    const a = E.tick(s, t);
    expect(E.tick(a, t)).toEqual(a);
    expect(E.tick(JSON.parse(JSON.stringify(s)), t)).toEqual(a);
  });
});

describe("veto", () => {
  it("mapa inválido é ignorado", () => {
    const s = inVeto();
    expect(E.vetoMap(s, T0 + 21_500, "nao-existe")).toBe(s);
  });

  it("2 vetos de times diferentes, sobra 1, host e código", () => {
    const m = E.currentMatch(vetoAll(inVeto(), T0 + 22_000).s)!;
    expect(m.status).toBe("LOBBY_CREATING");
    expect(m.vetoes.map((v) => v.team).sort()).toEqual(["A", "B"]);
    expect(m.maps.filter((x) => !m.vetoes.some((v) => v.map === x))).toEqual([m.selectedMap]);
    expect(m.playerIds).toContain(m.hostId);
    expect(m.lobbyCode).toMatch(/^MSK-\d{4}$/);
  });
});

describe("partida", () => {
  it("resultado travado antes dos 6 min", () => {
    const { s } = inProgress();
    const m = E.currentMatch(s)!;
    expect(m.status).toBe("IN_PROGRESS");
    expect(E.voteResult(s, m.startedAt! + 359_000, "A")).toBe(s);
  });

  it("acelerar libera, 7+ votos + print fecham e aplicam pontos", () => {
    const { s, t } = inProgress();
    const done = E.tick(E.voteResult(E.accelerate(s, t), t, "A"), t + 20_000);
    const m = E.currentMatch(done)!;
    expect(m.status).toBe("COMPLETED");
    expect(m.evidence).not.toBeNull();
    expect(pointsOf(done.txs, ME)).toBe(1000 + m.deltas![ME]);
    expect(Object.values(m.deltas!).reduce((a, b) => a + b, 0)).toBe(0);
  });

  it("bots mandam gg quando a partida fecha", () => {
    const { s, t } = inProgress();
    const done = E.tick(E.accelerate(s, t), t + 20_000);
    expect(E.currentMatch(done)!.chat.some((c) => c.key === "gg")).toBe(true);
  });

  it("cancelamento 8/12 cancela sem pontos", () => {
    const { s, t } = inProgress();
    const c = E.tick(E.requestCancel(s, t), t + 15_000);
    const id = s.currentMatchId!;
    expect(c.matches[id].status).toBe("CANCELLED");
    expect(c.txs.some((x) => x.matchId === id)).toBe(false);
  });
});

describe("moderação", () => {
  it("invalidar duas vezes estorna uma vez", () => {
    const { s, t } = inProgress();
    const done = E.tick(E.accelerate(s, t), t + 20_000);
    const id = done.currentMatchId!;
    const once = E.invalidateMatch(done, t + 30_000, id, "print não confere");
    const twice = E.invalidateMatch(once, t + 31_000, id, "de novo");
    expect(twice).toBe(once);
    expect(pointsOf(twice.txs, ME)).toBe(1000);
    expect(twice.matches[id].status).toBe("INVALIDATED");
    expect(twice.matches[id].invalidation!.by).toBe(ME);
  });

  it("seed traz 1 partida em revisão (print contradiz)", () => {
    const s = E.createInitialState(42, T0);
    const review = Object.values(s.matches).filter((m) => m.status === "UNDER_REVIEW");
    expect(review).toHaveLength(1);
    expect(review[0].flagged).toBe(true);
    expect(review[0].evidence).toBe(E.printFor(review[0].winner === "A" ? "B" : "A"));
  });

  it("partidas normais da seed têm print do vencedor", () => {
    const s = E.createInitialState(42, T0);
    const ok = Object.values(s.matches).filter((m) => m.status === "COMPLETED");
    expect(ok.every((m) => m.evidence === E.printFor(m.winner!))).toBe(true);
  });

  it("print automático do host mostra o vencedor sorteado", () => {
    const { s, t } = inProgress();
    const done = E.tick(E.accelerate(s, t), t + 20_000);
    const m = E.currentMatch(done)!;
    expect(m.evidence).toBe(E.printFor(m.rolledWinner!));
  });
});

describe("recompensa", () => {
  it("MSK é pulado e a vaga desce", () => {
    const rows = Array.from({ length: 14 }, (_, i) => ({ tags: (i === 1 || i === 4 ? ["MSK"] : []) as ("PRO" | "MSK")[] }));
    const slots = E.rewardSlots(rows);
    expect(slots.size).toBe(10);
    expect(slots.has(1)).toBe(false);
    expect(slots.has(4)).toBe(false);
    expect(slots.has(11)).toBe(true);
  });
});
