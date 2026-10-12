"use client";

import {
  Ban,
  Check,
  MapPin,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import {
  mapInfo,
  mapModeLabel,
} from "@/lib/game-data";
import { expected } from "@/lib/game/elo";
import { teamOf } from "@/lib/game/match";
import type {
  LiveMatch,
  PublicPlayer,
} from "@/lib/game/types";
import { send } from "@/lib/live/socket";
import {
  mmss,
  useServerNow,
} from "@/lib/use-now";
import { cn } from "@/lib/utils";

import { TeamList } from "./team-list";

export function VetoBoard({
  m,
  players,
  meId,
  readOnly = false,
  standings,
}: {
  m: LiveMatch;
  players: Record<
    string,
    PublicPlayer
  >;
  meId: string;
  readOnly?: boolean;
  standings?: Record<string,{points:number;position:number|null}>;
}) {
  const t =
    useTranslations("veto");

  const reduceMotion =
    useReducedMotion();

  const now =
    useServerNow(500);

  const mine =
    teamOf(m, meId);

  const myTurn =
    !readOnly &&
    m.status ===
      "MAP_VETO" &&
    m.vetoTurn ===
      mine &&
    m.vetoes.length < 2;

  const pA =
    expected(
      m.strength.A,
      m.strength.B,
    );

  const turnLabel =
    m.status !==
    "MAP_VETO"
      ? t("done")
      : myTurn
        ? t("yourTurn")
        : t(
            "theirTurn",
            {
              team:
                m.vetoTurn,
            },
          );

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="mk-page-title">
          {t("title")}
        </h1>

        <p className="text-muted-foreground max-w-2xl text-sm">
          {t("subtitle")}
        </p>
      </div>

      <div className="border-border/70 bg-card/35 flex min-w-0 flex-col gap-2 rounded-lg border p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium tracking-wide uppercase">
            {t("favorite")}
          </span>

          <span className="tabular-nums">
            A{" "}
            {Math.round(
              pA * 100,
            )}
            % ·{" "}
            {Math.round(
              (1 - pA) *
                100,
            )}
            % B
          </span>
        </div>

        <div className="flex h-2 overflow-hidden rounded-full bg-white/6">
          <motion.span
            initial={false}
            animate={{
              width: `${pA * 100}%`,
            }}
            className="bg-primary h-full"
          />

          <span className="bg-accent-400/70 h-full flex-1" />
        </div>
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm font-semibold",
          myTurn
            ? "text-brand-300"
            : "text-muted-foreground",
        )}
        role="status"
        aria-live="polite"
      >
        <span
          className={cn(
            "size-2 rounded-full",
            myTurn
              ? "bg-primary"
              : "bg-ink-faint",
          )}
          aria-hidden
        />

        <div className="flex flex-col gap-1">
          {m.status === "MAP_VETO" && <span className="text-foreground text-lg font-bold">{t("activeTeam", { team: m.vetoTurn })}</span>}
          <span>{turnLabel}</span>
          {m.status === "MAP_VETO" && <span className="text-muted-foreground text-xs font-normal">{t("step", { n: m.vetoes.length + 1 })} · {t("rule")}</span>}
        </div>

        {m.status ===
          "MAP_VETO" &&
        m.vetoDeadline ? (
          <span className="text-foreground ml-auto rounded-lg border border-primary/30 bg-black/25 px-3 py-2 font-mono text-xl tabular-nums">
            {mmss(
              m.vetoDeadline -
                now,
            )}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {m.maps.map(
          (slug) => {
            const map =
              mapInfo(slug);

            if (!map) {
              return null;
            }

            const veto =
              m.vetoes.find(
                (item) =>
                  item.map ===
                  slug,
              );

            const picked =
              m.selectedMap ===
              slug;

            const canVeto =
              myTurn &&
              !veto;

            return (
              <motion.button
                key={slug}
                type="button"
                aria-pressed={m.vetoVotes?.[meId] === slug}
                disabled={
                  !canVeto
                }
                onClick={() =>
                  send(
                    "match:veto",
                    slug,
                  )
                }
                layout={
                  !reduceMotion
                }
                className={cn(
                  "group relative isolate flex min-h-[240px] min-w-0 flex-col justify-end overflow-hidden rounded-xl border text-left",
                  "transition-[border-color,box-shadow,transform] duration-200",

                  canVeto &&
                    "border-border cursor-pointer hover:-translate-y-1 hover:border-primary/80 hover:shadow-lg hover:shadow-primary/5",

                  !canVeto &&
                    !picked &&
                    !veto &&
                    "border-border/60",

                  veto &&
                    "border-destructive/40",

                  picked &&
                    "border-primary ring-1 ring-primary",
                )}
              >
                {map.image ? (
                  <Image
                    src={
                      map.image
                    }
                    alt={
                      map.name
                    }
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className={cn(
                      "-z-10 object-cover transition-[filter,transform] duration-500",

                      veto &&
                        "grayscale brightness-[0.35]",

                      canVeto &&
                        "group-hover:scale-105",
                    )}
                  />
                ) : (
                  <div className="bg-muted absolute inset-0 -z-10" />
                )}

                <span
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/45 to-black/5"
                  aria-hidden
                />

                {veto ? (
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-black/20"
                    aria-hidden
                  >
                    <Ban className="text-destructive size-14 opacity-70" />
                  </div>
                ) : null}

                <div className="relative flex flex-col gap-2 p-4">
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white/80 backdrop-blur-sm">
                    <MapPin className="size-3" />

                    {mapModeLabel(
                      map.mode,
                    )}
                  </span>

                  <span
                    className={cn(
                      "font-display text-xl font-bold leading-tight text-white",

                      veto &&
                        "line-through decoration-destructive decoration-2",
                    )}
                  >
                    {map.name}
                  </span>

                  <AnimatePresence
                    initial={
                      false
                    }
                  >
                    {veto ? (
                      <motion.span
                        key="vetoed"
                        initial={{
                          opacity: 0,
                          y: 4,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        className="text-destructive inline-flex items-center gap-1.5 text-sm font-semibold"
                      >
                        <Ban className="size-4" />

                        {t(
                          "vetoedBy",
                          {
                            team:
                              veto.team,
                          },
                        )}
                      </motion.span>
                    ) : picked ? (
                      <motion.span
                        key="picked"
                        initial={{
                          opacity: 0,
                          y: 4,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        className="text-success inline-flex items-center gap-1.5 text-sm font-semibold"
                      >
                        <Check className="size-4" />

                        {t(
                          "picked",
                        )}
                      </motion.span>
                    ) : canVeto ? (
                      <motion.span
                        key="available"
                        initial={{
                          opacity: 0,
                          y: 4,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        className="text-brand-300 mt-1 inline-flex items-center gap-1.5 text-sm font-semibold"
                      >
                        <Ban className="size-4" />

                        {t("voteToVeto", { n: Object.values(m.vetoVotes ?? {}).filter((map) => map === slug).length })}
                      </motion.span>
                    ) : null}
                  </AnimatePresence>
                </div>
              </motion.button>
            );
          },
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TeamList
          standings={standings}
          assignedRoles={m.assignedRoles}
          players={
            players
          }
          meId={meId}
          ids={m.teams.A}
          team="A"
          strength={
            m.strength.A
          }
          highlight={
            mine === "A"
          }
        />

        <TeamList
          standings={standings}
          assignedRoles={m.assignedRoles}
          players={
            players
          }
          meId={meId}
          ids={m.teams.B}
          team="B"
          strength={
            m.strength.B
          }
          highlight={
            mine === "B"
          }
        />
      </div>
    </div>
  );
}
