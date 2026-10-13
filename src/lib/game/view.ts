import type { LiveMatch, MatchView, MatchResult } from "./types";

const count = (m: LiveMatch, t: MatchResult) => Object.values(m.resultVotes).filter((v) => v === t).length;

/** O que cada jogador pode ver. Antes do veto ninguém sabe com quem caiu. */
export function viewFor(m: LiveMatch, pid: string): MatchView {
  const mine = m.resultVotes[pid];
  const base: MatchView = {
    ...m,
    resultVotes: mine ? { [pid]: mine } : {},
    readyCount: m.readyIds.length,
    voteCount: { A: count(m, "A"), B: count(m, "B"), DRAW: count(m, "DRAW") },
  };
  if (m.maps.length > 0) return base;
  return { ...base, playerIds: [], teams: { A: [], B: [] }, strength: { A: 0, B: 0 }, readyIds: m.readyIds.includes(pid) ? [pid] : [] };
}

/** Visão pra qualquer leitor: quem está fora não vê código do lobby, votos nem pedidos de cancelamento. */
export function publicView(m: LiveMatch, viewerId: string): MatchView {
  const v = viewFor(m, viewerId);
  if (m.playerIds.includes(viewerId)) return v;
  return { ...v, lobbyCode: null, resultVotes: {}, cancelYes: [], readyIds: [] };
}
