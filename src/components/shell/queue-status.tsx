"use client";

import { Search } from "lucide-react";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { send } from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";
import { mmss, useServerNow } from "@/lib/use-now";

/** A fila pertence à sessão, não à página que está aberta. */
export function QueueStatus() {
  const queue = useLive(state => state.s?.queue);
  const connected = useLive(state => state.connected);
  const now = useServerNow();
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const txt = (pt: string, en: string) => locale === "en" ? en : pt;

  if (!mounted || !queue) return null;
  return createPortal(
    <aside aria-label={txt("Status da fila", "Queue status")} className="fixed right-4 top-20 z-40 w-[min(21rem,calc(100vw-2rem))] rounded-xl border-2 border-primary/60 bg-card p-3 shadow-xl shadow-primary/15">
      <div className="flex items-center gap-2">
        <Search className="size-5 shrink-0 text-primary motion-safe:animate-pulse" aria-hidden />
        <p role="status" className="flex-1 text-sm font-semibold">
          {connected ? txt("Buscando partida", "Searching for a match") : txt("Reconectando à fila…", "Reconnecting to the queue…")}
        </p>
        <span className="font-mono text-sm tabular-nums">{mmss(now - queue.joinedAt)}</span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {connected ? txt("Você continua na fila mesmo navegando pelo site.", "You stay queued while browsing the site.") : txt("Confirmando seu status com o servidor. Aguarde.", "Checking your status with the server. Please wait.")}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{queue.size} {txt("na fila", "in queue")}</span>
        <Button size="sm" variant="outline" disabled={!connected} onClick={() => send("queue:leave")}>
          {txt("Sair da fila", "Leave queue")}
        </Button>
      </div>
    </aside>, document.body,
  );
}
