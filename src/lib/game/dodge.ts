import { teamDifficultyDelta, quitPenalty } from "./elo";
import { teamOf } from "./match";
import type { LiveMatch } from "./types";
export const DODGE_MS = 4 * 60_000;
export const SANCTION_WINDOW_MS = 24 * 60 * 60_000;
export const recentSanctions = (times: number[], now: number) => times.filter(at => at > now - SANCTION_WINDOW_MS && at <= now);
export const SANCTION_MINUTES = [5, 15, 30, 60, 180, 360, 720, 1440];
export const sanctionMs = (previous: number) => SANCTION_MINUTES[Math.min(Math.max(0, previous), SANCTION_MINUTES.length - 1)] * 60_000;
export function dodgeCost(m: LiveMatch, pid: string) {
  const team = teamOf(m, pid);
  if (!team) return 0;
  const opponent = team === "A" ? "B" : "A";
  return m.scoringVersion === "TEAM_DIFFICULTY_V1"
    ? -Math.round(1.5 * teamDifficultyDelta(m.strength[opponent], m.strength[team]).win)
    : quitPenalty(m.strength[team], m.strength[opponent]);
}
export const canDodge = (m: LiveMatch, pid: string, now: number) =>
  m.playerIds.includes(pid) && ["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"].includes(m.status) &&
  typeof m.dodgeDeadline === "number" && now < m.dodgeDeadline;
