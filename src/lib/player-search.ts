import type { PublicPlayer } from "./game/types";

export function matchesPlayerSearch(player: PublicPlayer, query: string): boolean {
  const term = query.trim().toLowerCase();
  return !term || [player.name, player.nickname, player.officialName, player.mosklubId, player.mrId]
    .some((value) => value?.toLowerCase().includes(term));
}
