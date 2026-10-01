"use client";

import { ArrowRight, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { currentMatch, joinQueue, leaveQueue } from "@/lib/sim/engine";
import { mmss, useNow } from "@/lib/use-now";
import { useDemo } from "@/stores/demo-store";

import { MatchStatusBadge } from "./match-status-badge";

const ACTIVE = new Set(["READY_CHECK", "MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"]);

/** Card "próximo passo", mesmo formato do card de foco do template. */
export function NextStepCard() {
  const t = useTranslations("dashboard.focus");
  const router = useRouter();
  const s = useDemo((d) => d.s);
  const act = useDemo((d) => d.act);
  const now = useNow(500);
  const m = currentMatch(s);

  let state: "idle" | "queue" | "cooldown" | "active" | "done" = "idle";
  if (m && ACTIVE.has(m.status)) state = "active";
  else if (m) state = "done";
  else if (s.queue) state = "queue";
  else if (now < s.cooldownUntil) state = "cooldown";

  const elapsed = s.queue ? now - s.queue.joinedAt : 0;
  const range = 50 + Math.floor(elapsed / 1000) * 10;

  return (
    <section
      aria-label={t("nextStep")}
      className="border-border/70 bg-card/35 grid min-w-0 gap-3 rounded-lg border p-3 @sm/main:p-4 @2xl/main:grid-cols-[minmax(0,1fr)_auto] @2xl/main:items-center @2xl/main:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-brand-400 text-xs font-semibold">{t("nextStep")}</span>
          <span className="text-muted-foreground text-xs" aria-hidden>
            ·
          </span>
          <span className="text-muted-foreground text-xs font-medium">{t(`${state}.label`)}</span>
          {m ? <MatchStatusBadge status={m.status} /> : null}
          {state === "queue" ? (
            <span className="text-foreground inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
              <span className="bg-primary size-1.5 animate-pulse rounded-full" aria-hidden />
              {mmss(elapsed)}
            </span>
          ) : null}
        </div>
        <h2 className="text-foreground text-base font-semibold text-balance">{t(`${state}.title`)}</h2>
        <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
          {t(`${state}.text`, { range, time: mmss(s.cooldownUntil - now) })}
        </p>
      </div>

      <div className="flex flex-col gap-2 @sm/main:flex-row">
        {state === "idle" && (
          <Button className="min-h-11 w-full gap-1.5 @sm/main:w-auto" onClick={() => act(joinQueue)}>
            <Search className="size-4" aria-hidden /> {t("idle.action")}
          </Button>
        )}
        {state === "queue" && (
          <Button variant="outline" className="min-h-11 w-full @sm/main:w-auto" onClick={() => act(leaveQueue)}>
            {t("queue.action")}
          </Button>
        )}
        {state === "cooldown" && (
          <Button disabled className="min-h-11 w-full tabular-nums @sm/main:w-auto">
            {mmss(s.cooldownUntil - now)}
          </Button>
        )}
        {state === "active" && (
          <Button className="min-h-11 w-full gap-1.5 @sm/main:w-auto" onClick={() => router.push("/app/match")}>
            {t("active.action")} <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
        {state === "done" && (
          <>
            <Button variant="outline" className="min-h-11 w-full @sm/main:w-auto" onClick={() => router.push("/app/match")}>
              {t("done.action")}
            </Button>
            <Button className="min-h-11 w-full gap-1.5 @sm/main:w-auto" onClick={() => act((st, n) => joinQueue(leaveQueue(st, n), n))}>
              <Search className="size-4" aria-hidden /> {t("done.again")}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

