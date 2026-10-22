import type { PlayerRole } from "./types";
export const PLAYER_ROLES: PlayerRole[] = ["MAIN_TANK", "OFF_TANK", "HITSCAN_DPS", "FLEX_DPS", "SUP"];
export const ROLE_LABELS: Record<PlayerRole,string> = {MAIN_TANK:"Main Tank",OFF_TANK:"Off Tank",HITSCAN_DPS:"Hitscan DPS",FLEX_DPS:"Flex DPS",SUP:"Suporte",TANK:"Tank (antigo)",DPS:"DPS (antigo)",FLEX:"Flex (antigo)"};
export function validRoles(value: unknown): value is PlayerRole[] {
  return Array.isArray(value) && value.length >= 1 && value.length <= PLAYER_ROLES.length &&
    value.every(r => PLAYER_ROLES.includes(r)) && new Set(value).size === value.length;
}
export function toggleRole(current: PlayerRole[], role: PlayerRole): PlayerRole[] {
  const selected = current.filter(r=>PLAYER_ROLES.includes(r));
  return selected.includes(role) ? selected.filter(r=>r!==role) : [...selected,role];
}
export function roleGroup(role:string):"TANK"|"DPS"|"SUP"|null {
  return ["MAIN_TANK","OFF_TANK","TANK"].includes(role) ? "TANK" : ["HITSCAN_DPS","FLEX_DPS","DPS"].includes(role) ? "DPS" : role === "SUP" ? "SUP" : null;
}
