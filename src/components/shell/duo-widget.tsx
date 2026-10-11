"use client";

import { Users, ChevronDown, ChevronUp } from "lucide-react";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { acceptDuo, rejectDuo, leaveDuo, cancelDuoInvite } from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";

export function DuoWidget() {
  const duo = useLive(state => state.duo);
  const live = useLive(state => state.s);
  const connected = useLive(state => state.connected);
  const en = useLocale() === "en";
  const [collapsed, setCollapsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const partnerId = duo.party?.memberIds.find(id => id !== live?.me.id) ?? duo.incoming?.fromId ?? duo.outgoing?.toId;
  useEffect(() => {
    if (!partnerId) return;
    const controller = new AbortController();
    void fetch("/api/friends", { signal: controller.signal, cache: "no-store" }).then(async response => {
      if (!response.ok) return;
      const data = await response.json() as { friends: { player: { id: string; name: string; nickname: string | null } }[] };
      setNames(Object.fromEntries(data.friends.map(({ player }) => [player.id, player.nickname ?? player.name])));
    }).catch(() => {});
    return () => controller.abort();
  }, [partnerId]);
  if (!duo.party && !duo.incoming && !duo.outgoing) return null;
  const active = live?.match && ["READY_CHECK", "MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"].includes(live.match.status);
  const title = duo.party ? (en ? "Duo active" : "Party Duo ativa") : duo.incoming ? (en ? "Duo invitation" : "Convite para Duo") : (en ? "Invitation pending" : "Convite enviado");
  async function action(fn: () => Promise<string | null>) {
    setBusy(true);
    try {
      const error = await fn();
      if (error) toast.error(en ? "Could not complete the action. Check the party in Friends." : "Não foi possível concluir. Confira a party na área de Amigos.");
    } finally { setBusy(false); }
  }
  return (
    <aside aria-label={title} className="fixed bottom-16 left-4 z-40 w-[min(20rem,calc(100vw-2rem))] rounded-xl border-2 border-primary/60 bg-card p-4 shadow-xl shadow-primary/15 sm:bottom-4">
      <div className="flex items-center gap-2">
        <Users className="size-5 text-primary" />
        <strong className="flex-1 text-sm">{title}</strong>
        <button type="button" className="rounded p-1 hover:bg-muted" aria-label={en ? "Expand or collapse party" : "Expandir ou recolher party"} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
      </div>
      {!collapsed && <div className="mt-3 space-y-3 text-sm">
        <p className="truncate">{partnerId ? names[partnerId] ?? (en ? "Your friend" : "Seu amigo") : ""}</p>
        <p role="status" className="text-xs text-muted-foreground">
          {!connected ? (en ? "Reconnecting — waiting for party status" : "Reconectando — aguardando estado da party") : live?.queue ? (en ? "Both members queued together" : "Os dois estão na fila juntos") : active ? (en ? "Match found — both must confirm" : "Partida encontrada — cada um precisa confirmar") : duo.party ? (en ? "Ready to queue together" : "Prontos para entrar juntos na fila") : duo.incoming ? (en ? "Accept to form the party before queuing" : "Aceite para formar a party antes de entrar na fila") : (en ? "Waiting for your friend to accept" : "Aguardando seu amigo aceitar")}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {duo.incoming && <>
            <button disabled={busy || !connected} onClick={() => void action(acceptDuo)} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50">{en ? "Accept" : "Aceitar"}</button>
            <button disabled={busy || !connected} onClick={() => void action(rejectDuo)} className="rounded border px-3 py-2 disabled:opacity-50">{en ? "Decline" : "Recusar"}</button>
          </>}
          <Link href="/app/friends" className="text-primary underline">{en ? "Friends" : "Ver amigos"}</Link>
          {duo.outgoing && !duo.party && <button disabled={busy || !connected} onClick={()=>void action(cancelDuoInvite)} className="rounded border px-3 py-2 disabled:opacity-50">{en?"Cancel invitation":"Cancelar convite"}</button>}
          {duo.party && <button disabled={busy || !connected || !!live?.queue || !!active} onClick={() => void action(leaveDuo)} className="text-xs text-muted-foreground underline disabled:opacity-40">{en ? "Leave Duo" : "Sair do Duo"}</button>}
        </div>
      </div>}
    </aside>
  );
}
