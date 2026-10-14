"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { CalendarClock } from "lucide-react";
import { seasonRemaining } from "@/lib/game/season-schedule";

export function SeasonCountdown({ name, endsAt, serverNow }: { name: string; endsAt: number; serverNow: number }) {
  const en = useLocale() === "en";
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    // One local clock: no polling, database queries or browser-clock dependency.
    const start = performance.now();
    setNow(serverNow);
    const tick = () => setNow(serverNow + performance.now() - start);
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const left = seasonRemaining(endsAt, now);
  const end = new Intl.DateTimeFormat(en ? "en-US" : "pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(endsAt);
  return <section className="border-primary/30 bg-primary/5 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3" aria-label={en ? "Season countdown" : "Contagem regressiva da season"}>
    <div className="flex items-center gap-3"><CalendarClock className="text-primary size-5 shrink-0" aria-hidden />
      <div><p className="text-sm font-semibold">{name} · {en ? "Scheduled reset" : "Reset previsto"}</p>
        <p className="text-muted-foreground text-xs"><time dateTime={new Date(endsAt).toISOString()}>{end}</time> · {en ? "Brasília time (UTC−3)" : "Horário de Brasília (UTC−3)"}</p>
      </div>
    </div>
    <div className="font-mono text-lg font-semibold tabular-nums" role="timer">
      {now >= endsAt ? (en ? "Scheduled time reached" : "Prazo previsto atingido") : `${left.days}d ${String(left.hours).padStart(2,"0")}h ${String(left.minutes).padStart(2,"0")}m ${String(left.seconds).padStart(2,"0")}s`}
    </div>
  </section>;
}
