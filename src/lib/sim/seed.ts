import { HEROES, rankScore, type HeroClass, type RankSlug } from "@/lib/game-data";
import { matchDelta, expected } from "./elo";
import { applyMatch, pointsOf } from "./ledger";
import { mmScore, splitTeams } from "./matchmaking";
import { rand } from "./rng";
import type { Match, Player, PlayerRole, PointTx, Tag, Team } from "./types";

export const MAINLINE = ["Shuuw", "Leleo", "SneaZy", "Tigz", "Reach", "zSparkly"];
export const SUBS = ["6sas9", "DESCERLAPRABC", "WORTHLESSBUDDY", "Zeteek"];
export const MSK_NAMES = ["Shuuw", "Leleo"];
export const GENERIC_BOT = "Kaiser";
const BR_NICKS = [
  "Fumacinha", "Xandão", "Lukinhas", "Tchola", "Vitão", "Jujuba", "Nando", "Magrão", "Biscoito", "Tanaka",
  "Raposo", "Kenji", "Duda", "Galego", "Pipoca", "Bolacha", "Mandioca", "Trovão", "Sushi",
];

export const BOT_ROSTER = [...MAINLINE, ...SUBS, GENERIC_BOT];
export const printFor = (team: Team) => `/brand/print-${team.toLowerCase()}.webp`;
export const playerId = (name: string) => `p-${name.toLowerCase()}`;

const ROLES: PlayerRole[] = ["TANK", "DPS", "SUP", "FLEX"];
const ROLE_CLASS: Record<PlayerRole, HeroClass | null> = { TANK: "VANGUARD", DPS: "DUELIST", SUP: "STRATEGIST", FLEX: null };

export function favoriteHeroes(role: PlayerRole, ...key: (string | number)[]): string[] {
  const cls = ROLE_CLASS[role];
  const pool = HEROES.filter((h) => !cls || h.cls === cls).map((h) => h.slug);
  return [...pool].sort((a, b) => rand(...key, a) - rand(...key, b)).slice(0, 3);
}

function seedPlayer(name: string, seed: number, ranks: RankSlug[], tags: Tag[]): Player {
  const rank = ranks[Math.floor(rand(seed, name, "rank") * ranks.length)];
  const role = ROLES[Math.floor(rand(seed, name, "role") * ROLES.length)];
  return {
    id: playerId(name),
    name,
    rank,
    rankScore: rankScore(rank),
    matchesPlayed: 0,
    tags,
    role,
    favoriteHeroes: favoriteHeroes(role, seed, name),
    isBot: true,
  };
}

export function blankMatch(id: string, createdAt: number): Match {
  return {
    id,
    status: "READY_CHECK",
    createdAt,
    playerIds: [],
    teams: { A: [], B: [] },
    strength: { A: 0, B: 0 },
    readyIds: [],
    readyDeadline: 0,
    botReadyAt: {},
    maps: [],
    vetoes: [],
    vetoTurn: "A",
    botVetoAt: null,
    selectedMap: null,
    hostId: null,
    lobbyCode: null,
    startAt: null,
    startedAt: null,
    cancel: null,
    rolledWinner: null,
    resultVotes: {},
    botVoteAt: null,
    evidence: null,
    evidenceAt: null,
    winner: null,
    deltas: null,
    flagged: false,
    invalidation: null,
    chat: [],
    botChat: [],
    finishedAt: null,
  };
}

const HIGH: RankSlug[] = ["grandmaster", "celestial", "eternity", "one-above-all"];
const MID: RankSlug[] = ["gold", "platinum", "diamond", "grandmaster", "celestial"];

export function seedWorld(seed: number, now: number, mapSlugs: string[]) {
  const players: Record<string, Player> = {};
  for (const n of MAINLINE) players[playerId(n)] = seedPlayer(n, seed, HIGH, MSK_NAMES.includes(n) ? ["PRO", "MSK"] : ["PRO"]);
  for (const n of SUBS) players[playerId(n)] = seedPlayer(n, seed, HIGH, []);
  for (const n of [GENERIC_BOT, ...BR_NICKS]) players[playerId(n)] = seedPlayer(n, seed, MID, []);

  const ids = Object.keys(players);
  const matches: Record<string, Match> = {};
  let txs: PointTx[] = [];
  const TOTAL = 40;

  for (let i = 0; i < TOTAL; i++) {
    const id = `s1-${i + 1}`;
    const at = now - (TOTAL - i) * 3_600_000;
    const twelve = [...ids].sort((a, b) => rand(seed, id, a) - rand(seed, id, b)).slice(0, 12);
    const split = splitTeams(
      twelve.map((pid) => ({ id: pid, mm: mmScore({ ...players[pid], points: pointsOf(txs, pid) }) })),
    );
    // ponytail: viés a favor do roster mosKa só no histórico semeado, pra eles aparecerem no topo da demo.
    const rosterIds = BOT_ROSTER.slice(0, 10).map(playerId);
    const mskIds = MSK_NAMES.map(playerId);
    const roster = (side: string[]) => side.filter((pid) => rosterIds.includes(pid)).length + side.filter((pid) => mskIds.includes(pid)).length;
    const pA = Math.min(0.95, Math.max(0.05, expected(split.strengthA, split.strengthB) + 0.2 * (roster(split.A) - roster(split.B))));
    const winner: Team = rand(seed, id, "win") < pA ? "A" : "B";
    const [ws, ls] = winner === "A" ? [split.strengthA, split.strengthB] : [split.strengthB, split.strengthA];
    const d = matchDelta(ws, ls);
    const deltas: Record<string, number> = {};
    for (const pid of split.A) deltas[pid] = winner === "A" ? d.win : d.loss;
    for (const pid of split.B) deltas[pid] = winner === "B" ? d.win : d.loss;
    txs = applyMatch(txs, id, deltas, at);
    for (const pid of twelve) players[pid] = { ...players[pid], matchesPlayed: players[pid].matchesPlayed + 1 };

    const resultVotes: Record<string, Team> = {};
    for (const pid of twelve) resultVotes[pid] = winner;
    const flagged = i === TOTAL - 2;
    matches[id] = {
      ...blankMatch(id, at),
      status: flagged ? "UNDER_REVIEW" : "COMPLETED",
      playerIds: twelve,
      teams: { A: split.A, B: split.B },
      strength: { A: split.strengthA, B: split.strengthB },
      readyIds: twelve,
      selectedMap: mapSlugs[Math.floor(rand(seed, id, "map") * mapSlugs.length)],
      startedAt: at,
      rolledWinner: winner,
      resultVotes,
      evidence: printFor(flagged ? (winner === "A" ? "B" : "A") : winner),
      winner,
      deltas,
      flagged,
      finishedAt: at + 15 * 60_000,
    };
  }

  const season0 = ids
    .map((pid) => ({ playerId: pid, points: 1000 + Math.round((rand(seed, "s0", pid) - 0.45) * 420) }))
    .sort((a, b) => b.points - a.points);

  return { players, matches, txs, season0 };
}
