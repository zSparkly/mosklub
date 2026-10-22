import type { RankSlug } from "@/lib/game-data";

export type Team = "A" | "B";
export type MatchResult = Team | "DRAW";
export type Tag = "PRO" | "MSK" | "BETA_TESTER";
export type PlayerRole = "MAIN_TANK" | "OFF_TANK" | "HITSCAN_DPS" | "FLEX_DPS" | "SUP" | "DPS" | "TANK" | "FLEX";
export type MatchStatus =
  | "READY_CHECK"
  | "MAP_VETO"
  | "LOBBY_CREATING"
  | "IN_PROGRESS"
  | "CANCELLED"
  | "COMPLETED"
  | "UNDER_REVIEW"
  | "INVALIDATED";

export const ACTIVE_STATUSES: MatchStatus[] = ["READY_CHECK", "MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"];
export const isActive = (s: MatchStatus) => ACTIVE_STATUSES.includes(s);

export interface PublicPlayer {
  id: string;
  mosklubId?: string;
  mrId?: string | null;
  bannerUrl?: string;
  name: string;
  officialName?: string | null;
  nickname: string | null;
  rank: RankSlug;
  tags: Tag[];
  selectedTag?: Tag | null;
  playRole: PlayerRole;
  playRoles?: PlayerRole[];
  favoriteHeroes: string[];
  inMd10: boolean;
}

export interface LiveMatch {
  id: string;
  number?: number;
  seasonId: number;
  status: MatchStatus;
  createdAt: number;
  lockMs: number;
  playerIds: string[];
  teams: Record<Team, string[]>;
  assignedRoles?: Record<string, string>;
  startingPoints?: Record<string, number>;
  scoringVersion?: "TEAM_DIFFICULTY_V1";
  dodgeDeadline?: number;
  dodgedBy?: string;
  cancellationReason?: string;
  strength: Record<Team, number>;
  readyIds: string[];
  readyDeadline: number;
  maps: string[];
  vetoes: { map: string; team: Team; by: string | null }[];
  vetoVotes?: Record<string, string>;
  vetoTurn: Team;
  vetoDeadline: number | null;
  selectedMap: string | null;
  hostId: string | null;
  lobbyCode: string | null;
  lobbyDeadline: number | null;
  startedAt: number | null;
  cancelYes: string[];
  resultVotes: Record<string, MatchResult>;
  draw?: boolean;
  evidence: string | null;
  evidenceBy?: string;
  evidenceAt?: number;
  winner: Team | null;
  deltas: Record<string, number> | null;
  reviewReason: "split" | "timeout" | null;
  finishedAt: number | null;
}

export interface MatchView extends LiveMatch {
  readyCount: number;
  voteCount: Record<MatchResult, number>;
}

export interface ChatLine {
  id: number;
  playerId: string;
  text: string;
  at: number;
}

export interface LiveState {
  now: number;
  me: { id: string; points: number | null; cooldownUntil: number; nextPenaltyMs?: number };
  dodgeRequeue?: { matchId: string; name: string; confirmed: boolean; kicked?: boolean } | null;
  duoCooldown?: { name: string; until: number } | null;
  queue: { joinedAt: number; size: number } | null;
  match: MatchView | null;
  players: Record<string, PublicPlayer>;
}

export interface LeaderRow {
  player: PublicPlayer;
  points: number;
  wins: number;
  losses: number;
  position: number;
  rewardEligible: boolean;
}
