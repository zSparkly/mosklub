import { MAPS } from "@/lib/game-data";
import { matchDelta } from "./elo";
import { splitTeams } from "./matchmaking";
import { rand } from "./rng";
import type { LiveMatch, Team } from "./types";

export const READY_MS = 60_000;
export const VETO_MS = 20_000;
export const LOBBY_MS = 600_000;
export const LOCK_MS = 360_000;
export const RESULT_MS = 5_400_000;
export const COOLDOWN_MS = 300_000;
export const POST_CHAT_MS = 900_000;
const CANCEL_VOTES = 8;
const RESULT_VOTES = 7;
const LOBBY_CODE = /^[A-Za-z0-9-]{3,20}$/;

const other = (t: Team): Team => (t === "A" ? "B" : "A");
const remaining = (m: LiveMatch) => m.maps.filter((x) => !m.vetoes.some((v) => v.map === x));
const count = (m: LiveMatch, t: Team) => Object.values(m.resultVotes).filter((v) => v === t).length;
export const teamOf = (m: LiveMatch, pid: string): Team | null => (m.teams.A.includes(pid) ? "A" : m.teams.B.includes(pid) ? "B" : null);
export const unlockAt = (m: LiveMatch) => (m.startedAt ?? Infinity) + m.lockMs;

export function createMatch(id: string, seasonId: number, now: number, players: { id: string; mm: number }[], lockMs = LOCK_MS): LiveMatch {
  const split = splitTeams(players);
  return {
    id,
    seasonId,
    status: "READY_CHECK",
    createdAt: now,
    lockMs,
    playerIds: players.map((p) => p.id),
    teams: { A: split.A, B: split.B },
    strength: { A: split.strengthA, B: split.strengthB },
    readyIds: [],
    readyDeadline: now + READY_MS,
    maps: [],
    vetoes: [],
    vetoTurn: "A",
    vetoDeadline: null,
    selectedMap: null,
    hostId: null,
    lobbyCode: null,
    lobbyDeadline: null,
    startedAt: null,
    cancelYes: [],
    resultVotes: {},
    evidence: null,
    winner: null,
    deltas: null,
    reviewReason: null,
    finishedAt: null,
  };
}

export function accept(m: LiveMatch, now: number, pid: string): LiveMatch {
  if (m.status !== "READY_CHECK" || now > m.readyDeadline || !m.playerIds.includes(pid) || m.readyIds.includes(pid)) return m;
  const readyIds = [...m.readyIds, pid];
  if (readyIds.length < 12) return { ...m, readyIds };
  const maps = MAPS.map((x) => x.slug)
    .sort((a, b) => rand(m.id, "maps", a) - rand(m.id, "maps", b))
    .slice(0, 3);
  return { ...m, readyIds, status: "MAP_VETO", maps, vetoTurn: "A", vetoDeadline: now + VETO_MS };
}

function passVeto(m: LiveMatch, now: number, map: string, by: string | null): LiveMatch {
  const vetoes = [...m.vetoes, { map, team: m.vetoTurn, by }];
  if (vetoes.length < 2) return { ...m, vetoes, vetoTurn: other(m.vetoTurn), vetoDeadline: now + VETO_MS };
  const done = { ...m, vetoes };
  return {
    ...done,
    status: "LOBBY_CREATING",
    vetoDeadline: null,
    selectedMap: remaining(done)[0],
    hostId: m.playerIds[Math.floor(rand(m.id, "host") * m.playerIds.length)],
    lobbyDeadline: now + LOBBY_MS,
  };
}

export function veto(m: LiveMatch, now: number, pid: string, map: string): LiveMatch {
  if (m.status !== "MAP_VETO" || teamOf(m, pid) !== m.vetoTurn || !remaining(m).includes(map)) return m;
  return passVeto(m, now, map, pid);
}

export function setLobbyCode(m: LiveMatch, now: number, pid: string, code: string): LiveMatch {
  const c = code.trim();
  if (m.status !== "LOBBY_CREATING" || pid !== m.hostId || !LOBBY_CODE.test(c)) return m;
  return { ...m, status: "IN_PROGRESS", lobbyCode: c, lobbyDeadline: null, startedAt: now };
}

export function voteCancel(m: LiveMatch, now: number, pid: string): LiveMatch {
  if ((m.status !== "LOBBY_CREATING" && m.status !== "IN_PROGRESS") || !m.playerIds.includes(pid) || m.cancelYes.includes(pid)) return m;
  const cancelYes = [...m.cancelYes, pid];
  return cancelYes.length >= CANCEL_VOTES ? { ...m, cancelYes, status: "CANCELLED", finishedAt: now } : { ...m, cancelYes };
}

export function complete(m: LiveMatch, winner: Team, now: number): LiveMatch {
  const d = matchDelta(m.strength[winner], m.strength[other(winner)]);
  const deltas: Record<string, number> = {};
  for (const pid of m.teams[winner]) deltas[pid] = d.win;
  for (const pid of m.teams[other(winner)]) deltas[pid] = d.loss;
  return { ...m, status: "COMPLETED", winner, deltas, finishedAt: now };
}

function settle(m: LiveMatch, now: number): LiveMatch {
  const a = count(m, "A");
  const b = count(m, "B");
  const winner: Team | null = a >= RESULT_VOTES ? "A" : b >= RESULT_VOTES ? "B" : null;
  if (winner && m.evidence) return complete(m, winner, now);
  if (!winner && Math.max(a, b) + (12 - a - b) < RESULT_VOTES) return { ...m, status: "UNDER_REVIEW", reviewReason: "split", finishedAt: now };
  return m;
}

const canReport = (m: LiveMatch, now: number, pid: string) => m.status === "IN_PROGRESS" && now >= unlockAt(m) && m.playerIds.includes(pid);

export function voteResult(m: LiveMatch, now: number, pid: string, team: Team): LiveMatch {
  if (!canReport(m, now, pid) || (team !== "A" && team !== "B") || m.resultVotes[pid] === team) return m;
  return settle({ ...m, resultVotes: { ...m.resultVotes, [pid]: team } }, now);
}

export function attachEvidence(m: LiveMatch, now: number, pid: string, key: string): LiveMatch {
  if (!canReport(m, now, pid) || !key || m.evidence) return m;
  return settle({ ...m, evidence: key }, now);
}

/** Prazos absolutos: mesmo (m, now) dá o mesmo resultado, inclusive depois de reiniciar o servidor. */
export function tick(m: LiveMatch, now: number): LiveMatch {
  if (m.status === "READY_CHECK" && now > m.readyDeadline) return { ...m, status: "CANCELLED", finishedAt: now };
  if (m.status === "MAP_VETO" && m.vetoDeadline !== null && now >= m.vetoDeadline) {
    const left = remaining(m);
    return tick(passVeto(m, now, left[Math.floor(rand(m.id, "autoVeto", m.vetoes.length) * left.length)], null), now);
  }
  if (m.status === "LOBBY_CREATING" && m.lobbyDeadline !== null && now >= m.lobbyDeadline) return { ...m, status: "CANCELLED", finishedAt: now };
  if (m.status === "IN_PROGRESS" && m.startedAt !== null && now >= m.startedAt + RESULT_MS) {
    return { ...m, status: "UNDER_REVIEW", reviewReason: "timeout", finishedAt: now };
  }
  return m;
}
