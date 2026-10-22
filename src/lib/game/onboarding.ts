import { RANKS, type RankSlug } from "@/lib/game-data";
import { isValidMrId } from "./lookup";
import type { PlayerRole } from "./types";
import { PLAYER_ROLES } from "./player-roles";

export const ROLES: PlayerRole[] = PLAYER_ROLES;
export type OnboardingInput = { mrId: string; playRole: PlayerRole; nickname: string | null; manual: { name: string; rank: RankSlug } | null };

export function parseOnboarding(body: unknown): OnboardingInput | null {
  if (!body || typeof body !== "object") return null;
  const o = body as Record<string, unknown>;
  const mrId = String(o.mrId ?? "").trim();
  const playRole = o.playRole as PlayerRole;
  if (!isValidMrId(mrId) || !ROLES.includes(playRole)) return null;
  const nickname = String(o.nickname ?? "").trim().slice(0, 24) || null;
  const name = String(o.name ?? "").trim().slice(0, 24);
  const rank = o.rank as RankSlug;
  return { mrId, playRole, nickname, manual: name && RANKS.some((r) => r.slug === rank) ? { name, rank } : null };
}
