import { afterEach, beforeEach, expect, it } from "vitest";
import * as M from "@/lib/game/match";
import type { LiveState } from "@/lib/game/types";
import { mkPlayers, resetDb, tdb } from "@/test/db";
import { toInProgress } from "@/test/flow";
import { Hub, type Emit } from "./hub";

const T0 = 1_700_000_000_000;
let sent: { pid: string; ev: string; payload: unknown }[] = [];
const emit: Emit = (pid, ev, payload) => void sent.push({ pid, ev, payload });
const state = (pid: string) => [...sent].reverse().find((x) => x.pid === pid && x.ev === "state")!.payload as LiveState;

let hubs: Hub[] = [];
const mkHub = () => {
  const h = new Hub(tdb, emit);
  hubs.push(h);
  return h;
};

beforeEach(async () => {
  await resetDb();
  sent = [];
});
// Gravação pendente de um teste trava o TRUNCATE do próximo.
afterEach(async () => {
  await Promise.all(hubs.map((h) => h.flush()));
  hubs = [];
});

async function inReady() {
  const ids = await mkPlayers(12);
  const hub = mkHub();
  for (const id of ids) expect(await hub.join(id, T0)).toBeNull();
  await hub.step(T0 + 1000);
  return { hub, ids };
}

it("12 na fila viram ready check anônimo com aviso", async () => {
  const { ids } = await inReady();
  const s = state(ids[0]);
  expect(s.match!.status).toBe("READY_CHECK");
  expect(s.match!.playerIds).toEqual([]);
  expect(s.players).toEqual({});
  expect(sent.filter((x) => x.ev === "notice" && (x.payload as { key: string }).key === "matchFound")).toHaveLength(12);
});

it("entrar duas vezes, junto ou já em partida, dá busy", async () => {
  const [p] = await mkPlayers(1);
  const hub = mkHub();
  expect((await Promise.all([hub.join(p, T0), hub.join(p, T0)])).sort()).toEqual(["busy", null]);
  await hub.flush();
  await resetDb();
  const r = await inReady();
  expect(await r.hub.join(r.ids[0], T0 + 2000)).toBe("busy");
});

it("banido não entra", async () => {
  const [p] = await mkPlayers(1);
  await tdb.player.update({ where: { id: p }, data: { bannedUntil: new Date(T0 + 86_400_000) } });
  expect(await mkHub().join(p, T0)).toBe("banned");
});

it("ready check estourado: cooldown pra quem faltou, fila de volta pra quem confirmou", async () => {
  const { hub, ids } = await inReady();
  for (const id of ids.slice(0, 11)) hub.accept(id, T0 + 2000);
  await hub.step(T0 + 1000 + M.READY_MS + 1);
  await hub.flush();
  expect(state(ids[0]).queue!.joinedAt).toBe(T0);
  expect(state(ids[11]).me.cooldownUntil).toBeGreaterThan(T0);
  expect((await tdb.player.findUnique({ where: { id: ids[11] } }))!.cooldownUntil).not.toBeNull();
  expect(await hub.join(ids[11], T0 + 70_000)).toBe("cooldown");
});

it("partida inteira fecha e grava pontos uma vez", async () => {
  const ids = await mkPlayers(12);
  const hub = mkHub();
  const m = await toInProgress(hub, ids, T0);
  const t = M.unlockAt(m);
  expect(hub.canUpload(ids[0], t - 1)).toBe(false);
  expect(hub.canUpload(ids[0], t)).toBe(true);
  hub.evidence(ids[0], t, "k.webp");
  for (const id of ids.slice(0, 7)) hub.vote(id, t, "A");
  await hub.flush();
  expect(state(ids[0]).match!.status).toBe("COMPLETED");
  expect(await tdb.pointTx.count({ where: { matchId: m.id } })).toBe(12);
  expect((await tdb.match.findUnique({ where: { id: m.id } }))!.status).toBe("COMPLETED");
  expect(state(m.teams.A[0]).me.points).toBe(1016);
});

it("chat só depois do veto, 1 msg/s, chega pros 12 e fica no histórico", async () => {
  const { hub, ids } = await inReady();
  hub.chat(ids[0], T0 + 2000, "oi");
  for (const id of ids) hub.accept(id, T0 + 2000);
  hub.chat(ids[0], T0 + 3000, "  gl hf  ");
  hub.chat(ids[0], T0 + 3500, "spam");
  await hub.flush();
  expect(sent.filter((x) => x.ev === "chat")).toHaveLength(12);
  expect((await hub.history(ids[5])).map((l) => l.text)).toEqual(["gl hf"]);
});

it("reinício: partida ativa volta do banco e o prazo segue", async () => {
  const { hub, ids } = await inReady();
  for (const id of ids) hub.accept(id, T0 + 2000);
  await hub.flush();
  const again = mkHub();
  await again.boot();
  again.push(ids[0], T0 + 3000);
  expect(state(ids[0]).match!.status).toBe("MAP_VETO");
  expect(Object.keys(state(ids[0]).players)).toHaveLength(12);
  await again.step(T0 + 2000 + M.VETO_MS);
  expect(state(ids[0]).match!.vetoes).toHaveLength(1);
});

it("print enviado fecha o upload pros outros", async () => {
  const ids = await mkPlayers(12);
  const hub = mkHub();
  const m = await toInProgress(hub, ids, T0);
  const t = M.unlockAt(m);
  hub.evidence(ids[0], t, "k.webp");
  expect(hub.canUpload(ids[1], t)).toBe(false);
});

it("faltou no ready check: cooldown vale na hora, antes da gravação no banco", async () => {
  const { hub, ids } = await inReady();
  for (const id of ids.slice(0, 11)) hub.accept(id, T0 + 2000);
  await hub.step(T0 + 1000 + M.READY_MS + 1);
  expect(await hub.join(ids[11], T0 + 62_000)).toBe("cooldown");
});

it("sair durante o join cancela a entrada na fila", async () => {
  const [p] = await mkPlayers(1);
  const hub = mkHub();
  const pending = hub.join(p, T0);
  hub.leave(p, T0);
  await pending;
  expect(state(p).queue).toBeNull();
});

it("quem fechou a aba no ready check não volta pra fila", async () => {
  const { hub, ids } = await inReady();
  for (const id of ids.slice(0, 11)) hub.accept(id, T0 + 2000);
  hub.setOnline(ids[0], false);
  await hub.step(T0 + 1000 + M.READY_MS + 1);
  expect(state(ids[0]).queue).toBeNull();
  expect(state(ids[1]).queue).not.toBeNull();
});

it("gravação que falha é refeita: pontos chegam no banco", async () => {
  const ids = await mkPlayers(12);
  let fail = 1;
  const flaky = new Proxy(tdb, {
    get(t, k) {
      const v = Reflect.get(t, k);
      if (k === "$transaction" && fail > 0) {
        fail--;
        return () => Promise.reject(new Error("blip"));
      }
      return typeof v === "function" ? v.bind(t) : v;
    },
  });
  const hub = new Hub(flaky, emit);
  hubs.push(hub);
  const m = await toInProgress(hub, ids, T0);
  const t = M.unlockAt(m);
  hub.evidence(ids[0], t, "k.webp");
  for (const id of ids.slice(0, 7)) hub.vote(id, t, "A");
  await hub.flush();
  expect(await tdb.pointTx.count({ where: { matchId: m.id } })).toBe(12);
});

it("chat continua aberto 15 min depois da partida (gg), e fecha depois", async () => {
  const ids = await mkPlayers(12);
  const hub = mkHub();
  const m = await toInProgress(hub, ids, T0);
  const t = M.unlockAt(m);
  hub.evidence(ids[0], t, "k.webp");
  for (const id of ids.slice(0, 7)) hub.vote(id, t, "A");
  hub.chat(ids[3], t + 2000, "gg");
  hub.chat(ids[4], t + 16 * 60_000, "tarde demais");
  await hub.flush();
  expect((await hub.history(ids[0])).map((l) => l.text)).toEqual(["gg"]);
});
