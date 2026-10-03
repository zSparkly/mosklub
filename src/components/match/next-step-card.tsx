"use client";

import { ArrowRight, Search } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { tolerance } from "@/lib/game/queue";
import { isActive } from "@/lib/game/types";
import { send } from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";
import { mmss, useServerNow } from "@/lib/use-now";

import { MatchStatusBadge } from "./match-status-badge";
import { useJoinQueue } from "./use-join-queue";

/** Card "próximo passo", mesmo formato do card de foco do template. */
export function NextStepCard() {
  const t = useTranslations("dashboard.focus");
  const router = useRouter();
  const s = useLive((d) => d.s)!;
  const join = useJoinQueue();
  const now = useServerNow(500);
  const m = s.match;
  const cooldownUntil = s.me.cooldownUntil;

  let state: "idle" | "queue" | "cooldown" | "active" | "done" = "idle";
  if (m && isActive(m.status)) state = "active";
  else if (s.queue) state = "queue";
  else if (now < cooldownUntil) state = "cooldown";
  else if (m) state = "done";

  const elapsed = s.queue ? now - s.queue.joinedAt : 0;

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
          {m && state !== "queue" ? <MatchStatusBadge status={m.status} /> : null}
          {state === "queue" ? (
            <span className="text-foreground inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
              <span className="bg-primary size-1.5 rounded-full" aria-hidden />
              {mmss(elapsed)} · {t("queue.size", { n: s.queue!.size })}
            </span>
          ) : null}
        </div>
        <h2 className="text-foreground text-base font-semibold text-balance">{t(`${state}.title`)}</h2>
        <p className="text-muted-foreground max-w-2xl text-sm text-pretty">
          {t(`${state}.text`, { range: tolerance(elapsed), time: mmss(cooldownUntil - now) })}
        </p>
      </div>

      <div className="flex flex-col gap-2 @sm/main:flex-row">
        {state === "idle" && (
          <Button className="min-h-11 w-full gap-1.5 @sm/main:w-auto" onClick={join}>
            <Search className="size-4" aria-hidden /> {t("idle.action")}
          </Button>
        )}
        {state === "queue" && (
          <Button variant="outline" className="min-h-11 w-full @sm/main:w-auto" onClick={() => send("queue:leave")}>
            {t("queue.action")}
          </Button>
        )}
        {state === "cooldown" && (
          <Button disabled className="min-h-11 w-full tabular-nums @sm/main:w-auto">
            {mmss(cooldownUntil - now)}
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
            <Button className="min-h-11 w-full gap-1.5 @sm/main:w-auto" onClick={join}>
              <Search className="size-4" aria-hidden /> {t("done.again")}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
