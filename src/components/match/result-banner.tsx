"use client";

import { ArrowRight, Ban, Search, ShieldAlert, Trophy, XCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import type { ModInfo } from "@/lib/db/queries";
import { teamOf } from "@/lib/game/match";
import type { LiveMatch } from "@/lib/game/types";
import { cn } from "@/lib/utils";

import { PointsDelta } from "./points-delta";
import { useJoinQueue } from "./use-join-queue";

export function ResultBanner({ m, meId, points, mod }: { m: LiveMatch; meId: string; points: number | null; mod?: ModInfo }) {
  const t = useTranslations("result");
  const router = useRouter();
  const join = useJoinQueue();
  const reduceMotion = useReducedMotion();
  const mine = teamOf(m, meId);
  const delta = m.deltas?.[meId];

  const won = m.winner && mine === m.winner;
  const kind =
    m.status === "CANCELLED" ? "cancelled" : m.status === "INVALIDATED" ? "invalidated" : m.status === "UNDER_REVIEW" ? "review" : m.draw ? "draw" : won ? "win" : "loss";
  const Icon = { cancelled: XCircle, invalidated: Ban, review: ShieldAlert, win: Trophy, loss: XCircle, draw: Trophy }[kind];
  const showPoints = delta !== undefined && (kind === "win" || kind === "loss" || m.dodgedBy === meId);

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative overflow-hidden rounded-lg border p-4 md:p-6",
        kind === "win" ? "border-success/40 bg-success/[.06]" : kind === "loss" ? "border-primary/40 bg-primary/[.07]" : "border-border/70 bg-card/35",
      )}
    >
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <span className={cn("grid size-14 shrink-0 place-items-center rounded-full border", kind === "win" ? "border-success/40 text-success" : "border-primary/40 text-brand-300")}>
            <Icon className="size-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="mk-page-title">{t(kind)}</h1>
            {m.cancellationReason ? <p role="alert" className="mt-2 text-sm">{m.cancellationReason}</p> : null}
            {showPoints ? (
              <p className="mt-1 flex items-baseline gap-2">
                <PointsDelta value={delta!} className="font-display text-3xl font-bold" />
                <span className="text-muted-foreground text-sm">{t("points")}</span>
              </p>
            ) : (
              <p className="text-muted-foreground mt-1 text-sm">
                {kind === "invalidated" && mod?.reason ? t("reason", { reason: mod.reason }) : kind === "review" ? t("reviewText") : t("noPoints")}
              </p>
            )}
          </div>
        </div>

        {showPoints && points !== null ? (
          <dl className="border-border/70 bg-card/35 flex w-fit overflow-hidden rounded-lg border">
            {[
              [t("before"), points - delta!],
              [t("after"), points],
            ].map(([label, value], i) => (
              <div key={String(label)} className={cn("flex flex-col items-center px-4 py-2", i > 0 && "border-border/60 border-l")}>
                <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" asChild className="min-h-11">
            <Link href="/app/leaderboard">
              {t("board")} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
          <Button
            className="min-h-11 gap-1.5"
            onClick={() => {
              join();
              router.push("/app");
            }}
          >
            <Search className="size-4" aria-hidden /> {t("again")}
          </Button>
        </div>
      </div>
    </motion.section>
  );
}
