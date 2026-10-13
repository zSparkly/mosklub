"use client";

import { ArrowRight, MoveRight } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { mapInfo, rankForScore, rankImg, rankLabel } from "@/lib/game-data";
import type { LiveMatch } from "@/lib/game/types";
import { cn } from "@/lib/utils";

import { MatchStatusBadge } from "./match-status-badge";

export function MatchCard({ match, meId, href }: { match: LiveMatch; meId: string; href: string }) {
  const t = useTranslations("dashboard.card");
  const c = useTranslations("common");
  const locale = useLocale();
  const map = match.selectedMap ? mapInfo(match.selectedMap) : null;
  const userDelta = match.deltas?.[meId];
  const shortId = match.number ? `#${match.number}` : "—";
  const date = new Date(match.finishedAt ?? match.createdAt);

  return (
    <Card className="mk-interactive-card gap-0 overflow-hidden rounded-lg border-border/70 py-0 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between gap-2.5 border-b border-border/60 px-3 py-2 pb-2!">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-muted-foreground font-mono text-xs tabular-nums">{shortId}</span>
          <MatchStatusBadge status={match.status} />
        </div>
        {userDelta !== undefined && match.status !== "INVALIDATED" ? (
          <span className={cn("font-display text-sm font-bold tabular-nums", userDelta >= 0 ? "text-success" : "text-danger")}>
            {userDelta >= 0 ? "+" : ""}
            {userDelta}
          </span>
        ) : null}
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-3 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
            {map?.image ? <Image src={map.image} alt="" fill sizes="40px" className="object-cover" /> : null}
          </span>
          <div className="min-w-0">
            <p className="font-display truncate text-sm font-bold tracking-wide uppercase">{map ? map.name.split(": ").pop() : "—"}</p>
            <p className="text-sm font-semibold">{map?.mode ?? "6v6"}</p>
            <p className="text-muted-foreground truncate text-xs">{map?.name.split(": ")[0] ?? "Marvel Rivals"}</p>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_1.25rem_minmax(0,1fr)] items-center gap-1.5" aria-label={t("teams")}>
          <TeamStrength label={c("teamA")} score={match.strength.A} highlight={match.winner === "A"} />
          <MoveRight className="text-primary size-4 shrink-0" aria-hidden />
          <TeamStrength label={c("teamB")} score={match.strength.B} highlight={match.winner === "B"} />
        </div>

        <dl className="border-border/60 grid grid-cols-2 gap-3 border-t pt-3">
          <div className="min-w-0">
            <dt className="text-muted-foreground text-2xs leading-none">{t("result")}</dt>
            <dd className="mt-1 truncate text-xs font-medium">{match.draw ? (locale === "en" ? "Draw" : "Empate") : match.winner ? t("win", { team: match.winner }) : t("none")}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground text-2xs leading-none">{t("date")}</dt>
            <dd className="mt-1 truncate text-xs font-medium tabular-nums">
              {date.toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </dd>
          </div>
        </dl>
      </CardContent>

      <CardFooter className="border-border/60 justify-end border-t px-3 py-2.5">
        <Button asChild size="sm" className="h-9 gap-1.5">
          <Link href={href}>
            {t("open")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

function TeamStrength({ label, score, highlight }: { label: string; score: number; highlight: boolean }) {
  const rank = rankForScore(score);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="bg-background/35 grid size-10 shrink-0 place-items-center rounded-md" aria-hidden>
        <Image src={rankImg(rank)} alt="" width={34} height={34} className={highlight ? undefined : "opacity-70"} />
      </span>
      <span className="min-w-0">
        <span className={cn("block text-[10px] leading-none", highlight ? "text-brand-400 font-medium" : "text-muted-foreground")}>{label}</span>
        <span className="mt-1 block truncate text-xs leading-tight font-semibold">
          {rankLabel(rank)} · {Math.round(score)}
        </span>
      </span>
    </div>
  );
}
