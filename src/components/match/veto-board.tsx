"use client";

import { Ban, Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { mapInfo } from "@/lib/game-data";
import { expected } from "@/lib/game/elo";
import { teamOf } from "@/lib/game/match";
import type { LiveMatch, PublicPlayer } from "@/lib/game/types";
import { send } from "@/lib/live/socket";
import { mmss, useServerNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

import { TeamList } from "./team-list";

export function VetoBoard({
  m,
  players,
  meId,
  readOnly = false,
}: {
  m: LiveMatch;
  players: Record<string, PublicPlayer>;
  meId: string;
  readOnly?: boolean;
}) {
  const t = useTranslations("veto");
  const reduceMotion = useReducedMotion();
  const now = useServerNow(500);
  const mine = teamOf(m, meId);
  const myTurn = !readOnly && m.status === "MAP_VETO" && m.vetoTurn === mine && m.vetoes.length < 2;
  const pA = expected(m.strength.A, m.strength.B);
  const turnLabel =
    m.status !== "MAP_VETO" ? t("done") : myTurn ? t("yourTurn") : t("theirTurn", { team: m.vetoTurn });

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="mk-page-title">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
      </div>

      <div className="border-border/70 bg-card/35 flex min-w-0 flex-col gap-2 rounded-lg border p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium tracking-wide uppercase">{t("favorite")}</span>
          <span className="tabular-nums">
            A {Math.round(pA * 100)}% · {Math.round((1 - pA) * 100)}% B
          </span>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-white/6">
          <motion.span initial={false} animate={{ width: `${pA * 100}%` }} className="bg-primary h-full" />
          <span className="bg-accent-400/70 h-full flex-1" />
        </div>
      </div>

      <div className={cn("flex items-center gap-2 text-sm font-semibold", myTurn ? "text-brand-300" : "text-muted-foreground")} role="status" aria-live="polite">
        <span className={cn("size-2 rounded-full", myTurn ? "bg-primary" : "bg-ink-faint")} aria-hidden />
        {turnLabel}
        {m.status === "MAP_VETO" && m.vetoDeadline ? (
          <span className="text-muted-foreground ml-auto font-mono text-xs tabular-nums">{mmss(m.vetoDeadline - now)}</span>
        ) : null}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {m.maps.map((slug) => {
          const map = mapInfo(slug)!;
          const veto = m.vetoes.find((v) => v.map === slug);
          const picked = m.selectedMap === slug;
          const canVeto = myTurn && !veto;
          return (
            <motion.button
              key={slug}
              type="button"
              disabled={!canVeto}
              onClick={() => send("match:veto", slug)}
              layout={!reduceMotion}
              className={cn(
                "group relative isolate flex aspect-[16/10] min-w-0 flex-col justify-end overflow-hidden rounded-lg border text-left transition-[border-color,box-shadow,transform] duration-200",
                canVeto && "border-border hover:border-primary/70 hover:-translate-y-0.5 cursor-pointer",
                !canVeto && !picked && "border-border/60",
                picked && "border-primary ring-1 ring-primary",
              )}
            >
              <Image
                src={map.image!}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className={cn("-z-10 object-cover transition-[filter,transform] duration-500", veto && "grayscale brightness-50", canVeto && "group-hover:scale-105")}
              />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-transparent" aria-hidden />
              <div className="flex flex-col gap-0.5 p-3">
                <span className="text-muted-foreground text-[10px] font-semibold tracking-[0.14em] uppercase">{map.mode}</span>
                <span className={cn("font-display text-lg font-bold", veto && "line-through decoration-primary decoration-2")}>{map.name.split(": ").pop()}</span>
                <AnimatePresence initial={false}>
                  {veto ? (
                    <motion.span key="v" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-danger inline-flex items-center gap-1 text-xs font-semibold">
                      <Ban className="size-3.5" /> {t("vetoedBy", { team: veto.team })}
                    </motion.span>
                  ) : picked ? (
                    <motion.span key="p" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-success inline-flex items-center gap-1 text-xs font-semibold">
                      <Check className="size-3.5" /> {t("picked")}
                    </motion.span>
                  ) : canVeto ? (
                    <span className="text-brand-300 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100">{t("veto")}</span>
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TeamList players={players} meId={meId} ids={m.teams.A} team="A" strength={m.strength.A} highlight={mine === "A"} />
        <TeamList players={players} meId={meId} ids={m.teams.B} team="B" strength={m.strength.B} highlight={mine === "B"} />
      </div>
    </div>
  );
}
