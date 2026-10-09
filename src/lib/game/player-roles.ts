import type { PlayerRole } from "./types";
export const PLAYER_ROLES: PlayerRole[] = ["TANK", "DPS", "SUP", "FLEX"];
export function validRoles(value: unknown): value is PlayerRole[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= 2 &&
    value.every(r => PLAYER_ROLES.includes(r)) && new Set(value).size === value.length &&
    (!value.includes("FLEX") || value.length === 1);
}
export function toggleRole(current: PlayerRole[], role: PlayerRole): PlayerRole[] {
  if (role === "FLEX") return ["FLEX"];
  const next = current.filter(r => r !== "FLEX");
  if (next.includes(role)) return next.length === 1 ? ["FLEX"] : next.filter(r => r !== role);
  return next.length < 2 ? [...next, role] : next;
}
