import type { RankSlug } from "@/lib/game-data";

export type Team = "A" | "B";
export type Tag = "PRO" | "MSK";
export type PlayerRole = "SUP" | "DPS" | "TANK" | "FLEX";

/** CANCEL_REQUESTED e RESULT_PENDING da spec viram os campos `cancel` e `resultVotes`. */
export type MatchStatus =
  | "READY_CHECK"
  | "MAP_VETO"
  | "LOBBY_CREATING"
  | "IN_PROGRESS"
  | "CANCELLED"
  | "COMPLETED"
  | "UNDER_REVIEW"
  | "INVALIDATED";

export interface PointTx {
  id: string;
  matchId: string;
  playerId: string;
  amount: number;
  type: "match" | "reversal";
  reversedTxId?: string;
  at: number;
}

export interface Player {
  id: string;
  name: string;
  rank: RankSlug;
  rankScore: number;
  matchesPlayed: number;
  tags: Tag[];
  role: PlayerRole;
  favoriteHeroes: string[];
  isBot: boolean;
  mrId?: string;
  nickname?: string;
}

export interface ChatMsg {
  id: string;
  authorId: string;
  key?: string;
  params?: Record<string, string>;
  text?: string;
  at: number;
}

export interface Match {
  id: string;
  status: MatchStatus;
  createdAt: number;
  playerIds: string[];
  teams: { A: string[]; B: string[] };
  strength: { A: number; B: number };
  readyIds: string[];
  readyDeadline: number;
  botReadyAt: Record<string, number>;
  maps: string[];
  vetoes: { map: string; team: Team }[];
  vetoTurn: Team;
  botVetoAt: number | null;
  selectedMap: string | null;
  hostId: string | null;
  lobbyCode: string | null;
  startAt: number | null;
  startedAt: number | null;
  cancel: { yes: string[]; botYesAt: Record<string, number> } | null;
  rolledWinner: Team | null;
  resultVotes: Record<string, Team>;
  botVoteAt: Record<string, number> | null;
  evidence: string | null;
  evidenceAt: number | null;
  winner: Team | null;
  deltas: Record<string, number> | null;
  flagged: boolean;
  invalidation: { by: string; reason: string; at: number } | null;
  chat: ChatMsg[];
  botChat: { at: number; authorId: string; key: string; params?: Record<string, string> }[];
  finishedAt: number | null;
}

export interface DemoState {
  version: 1;
  seed: number;
  user: Player | null;
  players: Record<string, Player>;
  matches: Record<string, Match>;
  currentMatchId: string | null;
  queue: { joinedAt: number; matchAt: number } | null;
  cooldownUntil: number;
  txs: PointTx[];
  season0: { playerId: string; points: number }[];
  flags: { simulateDecline: boolean; modView: boolean };
  notices: { id: string; key: string; at: number }[];
}
