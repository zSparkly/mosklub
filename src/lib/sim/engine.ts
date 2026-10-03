import { MAPS, type RankSlug } from "@/lib/game-data";
import { expected, matchDelta } from "@/lib/game/elo";
import { applyMatch, pointsOf, reverseMatch } from "./ledger";
import { mmScore, splitTeams } from "@/lib/game/matchmaking";
import { rand } from "@/lib/game/rng";
import { BOT_ROSTER, blankMatch, favoriteHeroes, playerId, printFor, seedWorld } from "./seed";

export { printFor };
import type { DemoState, Match, Player, PlayerRole, Tag, Team } from "./types";

export type { DemoState, Match, Player } from "./types";

export const USER_ID = "me";
export const READY_MS = 60_000;
export const LOCK_MS = 360_000;
export const COOLDOWN_MS = 300_000;
const QUEUE_MS = 8_000;
const REQUEUE_MS = 3_000;
const LOBBY_MS = 8_000;
const ACTIVE = new Set(["READY_CHECK", "MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"]);

const other = (t: Team): Team => (t === "A" ? "B" : "A");
const isBot = (id: string) => id !== USER_ID;

export function createInitialState(seed: number, now: number): DemoState {
  const world = seedWorld(seed, now, MAPS.map((m) => m.slug));
  return {
    version: 1,
    seed,
    user: null,
    players: world.players,
    matches: world.matches,
    currentMatchId: null,
    queue: null,
    cooldownUntil: 0,
    txs: world.txs,
    season0: world.season0,
    flags: { simulateDecline: false, modView: false },
    notices: [],
  };
}

export const currentMatch = (s: DemoState): Match | null => (s.currentMatchId ? s.matches[s.currentMatchId] ?? null : null);
export const pointsFor = (s: DemoState, id: string) => pointsOf(s.txs, id);
export const userTeam = (m: Match): Team | null => (m.teams.A.includes(USER_ID) ? "A" : m.teams.B.includes(USER_ID) ? "B" : null);
export const unlockAt = (m: Match) => (m.startedAt ?? Infinity) + LOCK_MS;

function putMatch(s: DemoState, m: Match): DemoState {
  return { ...s, matches: { ...s.matches, [m.id]: m } };
}

function activeMatch(s: DemoState): Match | null {
  const m = currentMatch(s);
  return m && ACTIVE.has(m.status) ? m : null;
}

// ---------- ações do usuário ----------

export function onboard(
  s: DemoState,
  _now: number,
  i: { name: string; mrId: string; role: PlayerRole; rank: RankSlug; rankScore: number; nickname?: string },
): DemoState {
  const user: Player = {
    id: USER_ID,
    name: i.name,
    rank: i.rank,
    rankScore: i.rankScore,
    matchesPlayed: 0,
    tags: [],
    role: i.role,
    favoriteHeroes: favoriteHeroes(i.role, "user", i.mrId),
    isBot: false,
    mrId: i.mrId,
    nickname: i.nickname,
  };
  return { ...s, user, players: { ...s.players, [USER_ID]: user } };
}

export function joinQueue(s: DemoState, now: number): DemoState {
  if (!s.user || s.queue || activeMatch(s) || now < s.cooldownUntil) return s;
  return { ...s, queue: { joinedAt: now, matchAt: now + QUEUE_MS }, currentMatchId: null };
}

export function leaveQueue(s: DemoState, _now: number): DemoState {
  if (activeMatch(s)) return s;
  if (!s.queue && !s.currentMatchId) return s;
  return { ...s, queue: null, currentMatchId: null };
}

export function forceMatch(s: DemoState, now: number): DemoState {
  const q = s.queue ? s : joinQueue(s, now);
  return q.queue ? { ...q, queue: { ...q.queue, matchAt: now } } : s;
}

export function acceptReady(s: DemoState, now: number): DemoState {
  const m = currentMatch(s);
  if (!m || m.status !== "READY_CHECK" || now > m.readyDeadline || m.readyIds.includes(USER_ID)) return s;
  return putMatch(s, { ...m, readyIds: [...m.readyIds, USER_ID] });
}

export function vetoMap(s: DemoState, now: number, map: string): DemoState {
  const m = currentMatch(s);
  if (!m || m.status !== "MAP_VETO" || m.vetoes.length >= 2 || m.vetoTurn !== userTeam(m)) return s;
  if (!m.maps.includes(map) || m.vetoes.some((v) => v.map === map)) return s;
  return putMatch(s, passVeto(m, map, now));
}

export function sendChat(s: DemoState, now: number, text: string): DemoState {
  const m = activeMatch(s);
  const body = text.trim().slice(0, 300);
  if (!m || !body) return s;
  return putMatch(s, { ...m, chat: [...m.chat, { id: `${m.id}:u:${m.chat.length}`, authorId: USER_ID, text: body, at: now }] });
}

export function requestCancel(s: DemoState, now: number): DemoState {
  const m = currentMatch(s);
  if (!m || (m.status !== "IN_PROGRESS" && m.status !== "LOBBY_CREATING") || m.cancel) return s;
  const voters = m.playerIds
    .filter(isBot)
    .sort((a, b) => rand(m.id, "cancel", a) - rand(m.id, "cancel", b))
    .slice(0, 8);
  const botYesAt: Record<string, number> = {};
  for (const id of voters) botYesAt[id] = now + 2_000 + Math.floor(rand(m.id, "cancelAt", id) * 8_000);
  return putMatch(s, { ...m, cancel: { yes: [USER_ID], botYesAt } });
}

export function voteResult(s: DemoState, now: number, team: Team): DemoState {
  const m = currentMatch(s);
  if (!m || m.status !== "IN_PROGRESS" || now < unlockAt(m) || m.resultVotes[USER_ID] === team) return s;
  return putMatch(s, { ...m, resultVotes: { ...m.resultVotes, [USER_ID]: team } });
}

export function uploadEvidence(s: DemoState, now: number, dataUrl: string): DemoState {
  const m = currentMatch(s);
  if (!m || m.status !== "IN_PROGRESS" || now < unlockAt(m) || !dataUrl) return s;
  return putMatch(s, { ...m, evidence: dataUrl });
}

export function accelerate(s: DemoState, now: number): DemoState {
  const m = currentMatch(s);
  if (!m || m.status !== "IN_PROGRESS" || now >= unlockAt(m)) return s;
  return putMatch(s, { ...m, startedAt: now - LOCK_MS });
}

export function setFlag(s: DemoState, _now: number, f: "simulateDecline" | "modView", v: boolean): DemoState {
  if (s.flags[f] === v) return s;
  return { ...s, flags: { ...s.flags, [f]: v } };
}

export function confirmMatch(s: DemoState, _now: number, id: string): DemoState {
  const m = s.matches[id];
  if (!m || m.status !== "UNDER_REVIEW") return s;
  return putMatch(s, { ...m, status: "COMPLETED", flagged: false });
}

export function invalidateMatch(s: DemoState, now: number, id: string, reason: string): DemoState {
  const m = s.matches[id];
  if (!m || (m.status !== "COMPLETED" && m.status !== "UNDER_REVIEW") || !reason.trim()) return s;
  const next = putMatch(s, { ...m, status: "INVALIDATED", invalidation: { by: USER_ID, reason: reason.trim(), at: now } });
  return { ...next, txs: reverseMatch(s.txs, id, now) };
}

// ---------- relógio ----------

function createMatch(s: DemoState, now: number): DemoState {
  const id = `m${Object.keys(s.matches).length + 1}-${s.queue!.joinedAt}`;
  const bots = BOT_ROSTER.map(playerId).filter((pid) => s.players[pid]);
  const twelve = [USER_ID, ...bots.slice(0, 11)].sort((a, b) => rand(id, "seat", a) - rand(id, "seat", b));
  const split = splitTeams(twelve.map((pid) => ({ id: pid, mm: mmScore({ ...s.players[pid], points: pointsFor(s, pid) }) })));
  const decliner = s.flags.simulateDecline ? bots[Math.floor(rand(id, "decline") * 11)] : null;
  const botReadyAt: Record<string, number> = {};
  for (const pid of twelve) {
    if (isBot(pid) && pid !== decliner) botReadyAt[pid] = now + 2_000 + Math.floor(rand(id, "ready", pid) * 18_000);
  }
  const m: Match = {
    ...blankMatch(id, now),
    playerIds: twelve,
    teams: { A: split.A, B: split.B },
    strength: { A: split.strengthA, B: split.strengthB },
    readyDeadline: now + READY_MS,
    botReadyAt,
  };
  return { ...putMatch(s, m), queue: null, currentMatchId: id };
}

function botVetoTime(m: Match, now: number) {
  return now + 2_000 + Math.floor(rand(m.id, "vetoAt", m.vetoes.length) * 2_000);
}

function passVeto(m: Match, map: string, now: number): Match {
  const vetoes = [...m.vetoes, { map, team: m.vetoTurn }];
  const turn = other(m.vetoTurn);
  const next = { ...m, vetoes, vetoTurn: turn, botVetoAt: null as number | null };
  if (vetoes.length < 2 && turn !== userTeam(m)) next.botVetoAt = botVetoTime(next, now);
  return next;
}

function finishVeto(m: Match, now: number): Match {
  const bots = m.playerIds.filter(isBot);
  const pick = (k: string) => bots[Math.floor(rand(m.id, k) * bots.length)];
  const hostId = pick("host");
  const code = `MSK-${1000 + Math.floor(rand(m.id, "code") * 9000)}`;
  return {
    ...m,
    status: "LOBBY_CREATING",
    selectedMap: m.maps.find((x) => !m.vetoes.some((v) => v.map === x)) ?? null,
    hostId,
    lobbyCode: code,
    startAt: now + LOBBY_MS,
    botChat: [
      ...m.botChat,
      { at: now + 1_500, authorId: pick("glhf"), key: "glhf" },
      { at: now + 3_000, authorId: hostId, key: "hostCode", params: { code } },
      { at: now + 6_000, authorId: pick("ready"), key: "ready" },
    ],
  };
}

function completeMatch(s: DemoState, m: Match, winner: Team, now: number): DemoState {
  const loser = other(winner);
  const d = matchDelta(m.strength[winner], m.strength[loser]);
  const deltas: Record<string, number> = {};
  for (const pid of m.teams[winner]) deltas[pid] = d.win;
  for (const pid of m.teams[loser]) deltas[pid] = d.loss;
  const players = { ...s.players };
  for (const pid of m.playerIds) players[pid] = { ...players[pid], matchesPlayed: players[pid].matchesPlayed + 1 };
  // O relógio só emite chat de partida ativa, então o gg entra direto no chat.
  const gg = { id: `${m.id}:gg`, authorId: m.teams[winner].find(isBot) ?? m.playerIds.find(isBot)!, key: "gg", at: now };
  const done: Match = { ...m, status: "COMPLETED", winner, deltas, finishedAt: now, chat: [...m.chat, gg] };
  return { ...putMatch(s, done), players, user: players[USER_ID] ?? s.user, txs: applyMatch(s.txs, m.id, deltas, now) };
}

function emitBotChat(m: Match, now: number): Match {
  const have = new Set(m.chat.map((c) => c.id));
  const due = m.botChat
    .map((b, i) => ({ ...b, id: `${m.id}:b:${i}` }))
    .filter((b) => b.at <= now && !have.has(b.id));
  if (!due.length) return m;
  return { ...m, chat: [...m.chat, ...due.map((b) => ({ id: b.id, authorId: b.authorId, key: b.key, params: b.params, at: b.at }))] };
}

function advanceMatch(s: DemoState, m: Match, now: number): DemoState {
  const chatted = emitBotChat(m, now);
  if (chatted !== m) return putMatch(s, chatted);

  if (m.status === "READY_CHECK") {
    const due = Object.entries(m.botReadyAt).filter(([pid, at]) => at <= now && !m.readyIds.includes(pid)).map(([pid]) => pid);
    if (due.length) return putMatch(s, { ...m, readyIds: [...m.readyIds, ...due] });
    if (m.readyIds.length === 12) {
      const maps = MAPS.map((x) => x.slug).sort((a, b) => rand(m.id, "maps", a) - rand(m.id, "maps", b)).slice(0, 3);
      const vetoing: Match = { ...m, status: "MAP_VETO", maps, vetoTurn: "A" };
      return putMatch(s, { ...vetoing, botVetoAt: userTeam(m) === "A" ? null : botVetoTime(vetoing, now) });
    }
    if (now > m.readyDeadline) {
      const userReady = m.readyIds.includes(USER_ID);
      const cancelled = putMatch(s, { ...m, status: "CANCELLED", finishedAt: now });
      return {
        ...cancelled,
        currentMatchId: null,
        cooldownUntil: userReady ? s.cooldownUntil : now + COOLDOWN_MS,
        queue: userReady ? { joinedAt: now, matchAt: now + REQUEUE_MS } : null,
        notices: [...s.notices, { id: `${m.id}:timeout`, key: userReady ? "requeued" : "cooldown", at: now }],
      };
    }
    return s;
  }

  if (m.status === "MAP_VETO") {
    if (m.vetoes.length >= 2) return putMatch(s, finishVeto(m, now));
    if (m.botVetoAt !== null && now >= m.botVetoAt && m.vetoTurn !== userTeam(m)) {
      const left = m.maps.filter((x) => !m.vetoes.some((v) => v.map === x));
      return putMatch(s, passVeto(m, left[Math.floor(rand(m.id, "botVeto", m.vetoes.length) * left.length)], now));
    }
    return s;
  }

  if (m.status === "LOBBY_CREATING" || m.status === "IN_PROGRESS") {
    if (m.cancel) {
      const due = Object.entries(m.cancel.botYesAt).filter(([pid, at]) => at <= now && !m.cancel!.yes.includes(pid)).map(([pid]) => pid);
      if (due.length) return putMatch(s, { ...m, cancel: { ...m.cancel, yes: [...m.cancel.yes, ...due] } });
      if (m.cancel.yes.length >= 8) return putMatch(s, { ...m, status: "CANCELLED", finishedAt: now });
    }
  }

  if (m.status === "LOBBY_CREATING") {
    if (m.startAt !== null && now >= m.startAt) {
      const rolledWinner: Team = rand(m.id, "winner") < expected(m.strength.A, m.strength.B) ? "A" : "B";
      return putMatch(s, { ...m, status: "IN_PROGRESS", startedAt: m.startAt, rolledWinner });
    }
    return s;
  }

  if (m.status === "IN_PROGRESS") {
    const unlock = unlockAt(m);
    if (now < unlock) return s;
    if (m.botVoteAt === null) {
      const botVoteAt: Record<string, number> = {};
      for (const pid of m.playerIds.filter(isBot)) botVoteAt[pid] = unlock + 3_000 + Math.floor(rand(m.id, "voteAt", pid) * 9_000);
      return putMatch(s, { ...m, botVoteAt, evidenceAt: unlock + 15_000 });
    }
    const due = Object.entries(m.botVoteAt).filter(([pid, at]) => at <= now && !(pid in m.resultVotes)).map(([pid]) => pid);
    if (due.length) {
      const votes = { ...m.resultVotes };
      for (const pid of due) votes[pid] = botVote(m, pid);
      return putMatch(s, { ...m, resultVotes: votes });
    }
    if (!m.evidence && m.evidenceAt !== null && now >= m.evidenceAt) return putMatch(s, { ...m, evidence: printFor(m.rolledWinner!) });
    const count = (t: Team) => Object.values(m.resultVotes).filter((v) => v === t).length;
    const winner: Team | null = count("A") >= 7 ? "A" : count("B") >= 7 ? "B" : null;
    if (winner && m.evidence) return completeMatch(s, m, winner, now);
  }
  return s;
}

/** Bots votam no vencedor sorteado; 1 ou 2 discordam, pra parecer gente. */
function botVote(m: Match, pid: string): Team {
  const bots = m.playerIds.filter(isBot);
  const nDissent = 1 + Math.floor(rand(m.id, "nDissent") * 2);
  const dissent = [...bots].sort((a, b) => rand(m.id, "dissent", a) - rand(m.id, "dissent", b)).slice(0, nDissent);
  return dissent.includes(pid) ? other(m.rolledWinner!) : m.rolledWinner!;
}

function advance(s: DemoState, now: number): DemoState {
  if (s.queue && now >= s.queue.matchAt && !activeMatch(s)) return createMatch(s, now);
  const m = activeMatch(s);
  return m ? advanceMatch(s, m, now) : s;
}

/** Aplica as regras até o estado parar de mudar. Puro: mesmo (s, now) dá o mesmo resultado. */
export function tick(s: DemoState, now: number): DemoState {
  for (let i = 0; i < 64; i++) {
    const next = advance(s, now);
    if (next === s) return s;
    s = next;
  }
  return s;
}

// ---------- leitura ----------

export function rewardSlots<T extends { tags: Tag[] }>(rows: T[]): Set<number> {
  const slots = new Set<number>();
  rows.forEach((r, i) => {
    if (slots.size < 10 && !r.tags.includes("MSK")) slots.add(i);
  });
  return slots;
}

export interface LeaderRow {
  player: Player;
  points: number;
  wins: number;
  losses: number;
  position: number;
  rewardEligible: boolean;
}

export function leaderboard(s: DemoState): LeaderRow[] {
  const wl: Record<string, { w: number; l: number }> = {};
  for (const m of Object.values(s.matches)) {
    if (!m.winner || (m.status !== "COMPLETED" && m.status !== "UNDER_REVIEW")) continue;
    for (const pid of m.playerIds) {
      wl[pid] ??= { w: 0, l: 0 };
      if (m.teams[m.winner].includes(pid)) wl[pid].w++;
      else wl[pid].l++;
    }
  }
  const rows = Object.values(s.players)
    .map((player) => ({ player, points: pointsFor(s, player.id), wins: wl[player.id]?.w ?? 0, losses: wl[player.id]?.l ?? 0 }))
    .sort((a, b) => b.points - a.points || a.player.name.localeCompare(b.player.name));
  const slots = rewardSlots(rows.map((r) => r.player));
  return rows.map((r, i) => ({ ...r, position: i + 1, rewardEligible: slots.has(i) }));
}
