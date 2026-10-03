import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { pointsOf, recordCompletion } from "@/lib/db/ledger";
import { insertMatch, loadActive, saveMatch } from "@/lib/db/matches";
import { currentSeason, toPublic } from "@/lib/db/queries";
import * as M from "@/lib/game/match";
import { mmScore } from "@/lib/game/matchmaking";
import { findMatch, type QueueEntry } from "@/lib/game/queue";
import { isActive, type ChatLine, type LiveMatch, type LiveState, type PublicPlayer, type Team } from "@/lib/game/types";
import { viewFor } from "@/lib/game/view";

export type Emit = (playerId: string, event: "state" | "chat" | "notice", payload: unknown) => void;
export type JoinError = "busy" | "banned" | "cooldown";

// ponytail: tudo em memória, num processo só. Pra rodar 2+ instâncias do game, fila e partidas vão pro Redis.
export class Hub {
  private queue = new Map<string, QueueEntry>();
  private active = new Map<string, LiveMatch>();
  private seat = new Map<string, string>();
  private last = new Map<string, LiveMatch>();
  private entries = new Map<string, QueueEntry[]>();
  private people = new Map<string, PublicPlayer>();
  private points = new Map<string, number>();
  private cooldown = new Map<string, number>();
  private joining = new Set<string>();
  private leftWhileJoining = new Set<string>();
  private offline = new Set<string>();
  private chatAt = new Map<string, number>();
  private chain = new Map<string, Promise<unknown>>();
  private stepping = false;

  constructor(
    private db: PrismaClient,
    private emit: Emit,
    private lockMs = M.LOCK_MS,
  ) {}

  async boot() {
    const ms = await loadActive(this.db);
    const ids = [...new Set(ms.flatMap((m) => m.playerIds))];
    for (const p of await this.db.player.findMany({ where: { id: { in: ids } } })) this.people.set(p.id, toPublic(p));
    for (const m of ms) this.track(m);
  }

  flush() {
    return Promise.all(this.chain.values());
  }

  current(pid: string) {
    const id = this.seat.get(pid);
    return id ? this.active.get(id) : undefined;
  }

  async join(pid: string, now: number): Promise<JoinError | null> {
    if (this.queue.has(pid) || this.joining.has(pid) || this.seat.has(pid)) return "busy";
    if ((this.cooldown.get(pid) ?? 0) > now) return "cooldown";
    this.joining.add(pid);
    this.leftWhileJoining.delete(pid);
    try {
      const p = await this.db.player.findUniqueOrThrow({ where: { id: pid } });
      if (p.bannedUntil && p.bannedUntil.getTime() > now) return "banned";
      if (p.cooldownUntil && p.cooldownUntil.getTime() > now) return "cooldown";
      const season = await currentSeason(this.db);
      const points = await pointsOf(this.db, season.id, pid);
      this.people.set(pid, toPublic(p));
      this.points.set(pid, points);
      if (this.leftWhileJoining.delete(pid)) {
        this.joining.delete(pid);
        this.push(pid, now);
        return null;
      }
      this.queue.set(pid, { playerId: pid, mm: mmScore({ rankScore: p.rankScore, points, matchesPlayed: p.matchesPlayed }), joinedAt: now });
      this.last.delete(pid);
    } finally {
      this.joining.delete(pid);
    }
    this.push(pid, now);
    return null;
  }

  leave(pid: string, now: number) {
    if (this.joining.has(pid)) this.leftWhileJoining.add(pid);
    if (this.queue.delete(pid)) this.push(pid, now);
  }

  /** O transporte avisa quando o jogador fica sem nenhuma aba aberta. */
  setOnline(pid: string, online: boolean) {
    if (online) this.offline.delete(pid);
    else this.offline.add(pid);
  }

  async step(now: number) {
    if (this.stepping) return;
    this.stepping = true;
    try {
      for (const m of [...this.active.values()]) this.commit(M.tick(m, now), m, now);
      if (this.queue.size >= 12) {
        const season = await currentSeason(this.db);
        let ids: string[] | null;
        while ((ids = findMatch([...this.queue.values()], now))) this.start(ids, season.id, now);
      }
      for (const pid of this.queue.keys()) this.push(pid, now);
    } finally {
      this.stepping = false;
    }
  }

  accept(pid: string, now: number) {
    return this.act(pid, now, (m) => M.accept(m, now, pid));
  }
  veto(pid: string, now: number, map: string) {
    return this.act(pid, now, (m) => M.veto(m, now, pid, map));
  }
  code(pid: string, now: number, code: string) {
    return this.act(pid, now, (m) => M.setLobbyCode(m, now, pid, code));
  }
  cancel(pid: string, now: number) {
    return this.act(pid, now, (m) => M.voteCancel(m, now, pid));
  }
  vote(pid: string, now: number, team: Team) {
    return this.act(pid, now, (m) => M.voteResult(m, now, pid, team));
  }
  evidence(pid: string, now: number, key: string) {
    return this.act(pid, now, (m) => M.attachEvidence(m, now, pid, key));
  }

  canUpload(pid: string, now: number) {
    const m = this.current(pid);
    return !!m && m.status === "IN_PROGRESS" && !m.evidence && now >= M.unlockAt(m);
  }

  chat(pid: string, now: number, text: string) {
    const m = this.current(pid) ?? this.recentlyFinished(pid, now);
    const body = text.trim().slice(0, 300);
    if (!m || m.maps.length === 0 || !body || now - (this.chatAt.get(pid) ?? 0) < 1000) return;
    this.chatAt.set(pid, now);
    this.persist(m.id, async () => {
      const row = await this.db.chatMessage.create({ data: { matchId: m.id, playerId: pid, text: body } });
      const line: ChatLine = { id: row.id, playerId: pid, text: body, at: row.createdAt.getTime() };
      for (const p of m.playerIds) this.emit(p, "chat", line);
    });
  }

  /** Partida encerrada há menos de 15 min: o lobby ainda pode mandar o "gg". */
  private recentlyFinished(pid: string, now: number) {
    const m = this.last.get(pid);
    return m && m.finishedAt !== null && now - m.finishedAt < M.POST_CHAT_MS ? m : undefined;
  }

  async history(pid: string): Promise<ChatLine[]> {
    const m = this.current(pid) ?? this.last.get(pid);
    if (!m || m.maps.length === 0) return [];
    const rows = await this.db.chatMessage.findMany({ where: { matchId: m.id }, orderBy: { id: "asc" }, take: 200 });
    return rows.map((r) => ({ id: r.id, playerId: r.playerId, text: r.text, at: r.createdAt.getTime() }));
  }

  push(pid: string, now: number) {
    const m = this.current(pid) ?? this.last.get(pid) ?? null;
    const view = m ? viewFor(m, pid) : null;
    const players: Record<string, PublicPlayer> = {};
    for (const id of view?.playerIds ?? []) {
      const p = this.people.get(id);
      if (p) players[id] = p;
    }
    const q = this.queue.get(pid);
    const state: LiveState = {
      now,
      me: { id: pid, points: this.points.get(pid) ?? null, cooldownUntil: this.cooldown.get(pid) ?? 0 },
      queue: q ? { joinedAt: q.joinedAt, size: this.queue.size } : null,
      match: view,
      players,
    };
    this.emit(pid, "state", state);
  }

  private act(pid: string, now: number, f: (m: LiveMatch) => LiveMatch) {
    const m = this.current(pid);
    return m ? this.commit(f(m), m, now) : false;
  }

  private track(m: LiveMatch) {
    this.active.set(m.id, m);
    for (const pid of m.playerIds) this.seat.set(pid, m.id);
  }

  /**
   * Gravações da mesma partida saem em ordem; a memória é a fonte da verdade.
   * Toda gravação é idempotente (estado inteiro, ledger com dedupe), então dá pra repetir em erro de banco.
   */
  private persist(id: string, fn: () => Promise<unknown>) {
    const attempt = async () => {
      for (let i = 0; ; i++) {
        try {
          return await fn();
        } catch (e) {
          if (i >= 4) throw e;
          await new Promise((r) => setTimeout(r, 200 * 2 ** i));
        }
      }
    };
    const p = (this.chain.get(id) ?? Promise.resolve()).then(attempt).catch((e) => console.error("[game] persist", id, e));
    this.chain.set(id, p);
    void p.finally(() => {
      if (this.chain.get(id) === p) this.chain.delete(id);
    });
  }

  private start(ids: string[], seasonId: number, now: number) {
    const entries = ids.map((id) => this.queue.get(id)!);
    for (const id of ids) this.queue.delete(id);
    const m = M.createMatch(
      randomUUID(),
      seasonId,
      now,
      entries.map((e) => ({ id: e.playerId, mm: e.mm })),
      this.lockMs,
    );
    this.entries.set(m.id, entries);
    this.track(m);
    this.persist(m.id, () =>
      insertMatch(this.db, m).catch((e) => {
        // Retry depois de um insert que gravou mas não respondeu: a linha já existe.
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
      }),
    );
    for (const id of ids) {
      this.emit(id, "notice", { key: "matchFound" });
      this.push(id, now);
    }
  }

  private commit(next: LiveMatch, prev: LiveMatch, now: number) {
    if (next === prev) return false;
    this.active.set(next.id, next);
    if (isActive(next.status)) this.persist(next.id, () => saveMatch(this.db, next));
    else this.finish(next, now);
    for (const pid of next.playerIds) this.push(pid, now);
    return true;
  }

  private finish(m: LiveMatch, now: number) {
    this.active.delete(m.id);
    for (const pid of m.playerIds) {
      this.seat.delete(pid);
      this.last.set(pid, m);
    }
    if (m.status === "COMPLETED") {
      for (const pid of m.playerIds) {
        const p = this.points.get(pid);
        if (p !== undefined) this.points.set(pid, p + (m.deltas?.[pid] ?? 0));
      }
      this.persist(m.id, () => recordCompletion(this.db, m));
    } else {
      this.persist(m.id, () => saveMatch(this.db, m));
    }
    if (m.status === "CANCELLED" && m.maps.length === 0) this.readyTimeout(m, now);
    this.entries.delete(m.id);
  }

  // ponytail: se o game reiniciar durante o ready check, quem confirmou não volta sozinho pra fila (entries é só memória).
  private readyTimeout(m: LiveMatch, now: number) {
    const missing = m.playerIds.filter((id) => !m.readyIds.includes(id));
    const until = now + M.COOLDOWN_MS;
    for (const pid of missing) {
      this.cooldown.set(pid, until);
      this.emit(pid, "notice", { key: "cooldown" });
    }
    this.persist(m.id, () => this.db.player.updateMany({ where: { id: { in: missing } }, data: { cooldownUntil: new Date(until) } }));
    for (const e of this.entries.get(m.id) ?? []) {
      if (!m.readyIds.includes(e.playerId) || this.offline.has(e.playerId)) continue;
      this.queue.set(e.playerId, e);
      this.last.delete(e.playerId);
      this.emit(e.playerId, "notice", { key: "requeued" });
    }
  }
}
