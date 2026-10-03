import type { Hub } from "@/server/hub";

/** Leva 12 jogadores da fila até IN_PROGRESS, com todos os prazos em t. */
export async function toInProgress(hub: Hub, ids: string[], t: number) {
  for (const id of ids) await hub.join(id, t);
  await hub.step(t);
  for (const id of ids) hub.accept(id, t);
  for (let i = 0; i < 2; i++) {
    const m = hub.current(ids[0])!;
    hub.veto(m.teams[m.vetoTurn][0], t, m.maps.find((x) => !m.vetoes.some((v) => v.map === x))!);
  }
  hub.code(hub.current(ids[0])!.hostId!, t, "MSK-1234");
  return hub.current(ids[0])!;
}
