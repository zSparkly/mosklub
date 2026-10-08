"use client";

import {
  Activity,
  ArrowRight,
  Crown,
  GraduationCap,
  Hash,
  Lock,
  Trophy,
} from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { NovatoBadge } from "@/components/player/novato-badge";
import { Separator } from "@/components/ui/separator";
import { Link } from "@/i18n/navigation";
import { rankImg } from "@/lib/game-data";
import type {
  LeaderRow,
  LiveMatch,
} from "@/lib/game/types";
import { cn } from "@/lib/utils";

import { MatchCard } from "./match-card";
import { NextStepCard } from "./next-step-card";
import { TagList } from "./tag-badge";

type HomeStats = {
  points: number;
  wins: number;
  losses: number;
  inMd10: boolean;
  md10Progress: number;
};

export function HomeView({
  meId,
  rows,
  recent,
  stats,
}: {
  meId: string;
  rows: LeaderRow[];
  recent: LiveMatch[];
  stats: HomeStats;
}) {
  const t =
    useTranslations(
      "dashboard.home",
    );

  const me =
    rows.find(
      (r) =>
        r.player.id ===
        meId,
    );

  const metrics = [
    {
      label: t("points"),
      value: stats.points,
      icon: Activity,
      tone:
        "text-accent-400",
    },
    {
      label:
        t("position"),
      value:
        stats.inMd10
          ? "—"
          : me
            ? `#${me.position}`
            : "—",
      icon: Trophy,
      tone:
        "text-brand-400",
    },
    {
      label: t("record"),
      value: `${stats.wins}/${stats.losses}`,
      icon: Hash,
      tone:
        "text-ink-muted",
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-2 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between @3xl/main:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="mk-page-title">
            {t("title")}
          </h1>

          <p className="text-muted-foreground max-w-2xl text-sm">
            {t(
              "subtitle",
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2 @3xl/main:items-end">
          {stats.inMd10 ? (
            <div className="flex items-center gap-2">
              <NovatoBadge />

              <span className="text-muted-foreground text-xs font-medium">
                MD10{" "}
                <span className="text-foreground font-semibold tabular-nums">
                  {
                    stats.md10Progress
                  }
                  /10
                </span>
              </span>
            </div>
          ) : null}

          <dl className="border-border/70 bg-card/35 flex w-fit overflow-hidden rounded-lg border">
            {metrics.map(
              (
                {
                  label,
                  value,
                  icon: Icon,
                  tone,
                },
                index,
              ) => (
                <div
                  key={
                    label
                  }
                  className={cn(
                    "flex min-w-0 items-center justify-center gap-1.5 px-2 py-2 @sm/main:min-w-28 @sm/main:gap-2 @sm/main:px-3",

                    index >
                      0 &&
                      "border-border/60 border-l",
                  )}
                >
                  <Icon
                    className={cn(
                      "hidden size-3.5 shrink-0 @sm/main:block",
                      tone,
                    )}
                    strokeWidth={
                      1.75
                    }
                    aria-hidden
                  />

                  <dt className="text-muted-foreground truncate text-[10px] font-medium tracking-wide uppercase">
                    {
                      label
                    }
                  </dt>

                  <dd className="text-lg leading-6 font-semibold tabular-nums">
                    {
                      value
                    }
                  </dd>
                </div>
              ),
            )}
          </dl>
        </div>
      </div>

      <NextStepCard />

      <div className="grid gap-3 @4xl/main:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="border-border/70 bg-card/35 flex min-w-0 flex-col rounded-lg border">
          <div className="border-border/60 flex items-center justify-between border-b px-3 py-2.5">
            <h2 className="mk-section-title">
              {t(
                "top",
              )}
            </h2>

            <Link
              href="/app/leaderboard"
              className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1 text-xs font-semibold"
            >
              {t(
                "full",
              )}

              <ArrowRight
                className="size-3.5"
                aria-hidden
              />
            </Link>
          </div>

          <ol className="divide-border/40 flex flex-col divide-y">
            {rows
              .slice(0, 5)
              .map(
                (r) => (
                  <li
                    key={
                      r
                        .player
                        .id
                    }
                    className={cn(
                      "flex min-w-0 items-center gap-2.5 px-3 py-2",

                      r
                        .player
                        .id ===
                        meId &&
                        "bg-primary/10",
                    )}
                  >
                    <span
                      className={cn(
                        "w-6 font-display text-sm font-bold tabular-nums",

                        r.position <=
                          3
                          ? "text-brand-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {
                        r.position
                      }
                    </span>

                    <Image
                      src={rankImg(
                        r
                          .player
                          .rank,
                      )}
                      alt=""
                      width={
                        24
                      }
                      height={
                        24
                      }
                    />

                    <Link
                      href={`/app/profile/${
                        r
                          .player
                          .id ===
                        meId
                          ? "me"
                          : r
                              .player
                              .id
                      }`}
                      className="inline-flex min-w-0 items-center text-sm font-medium hover:underline"
                    >
                      <span className="truncate">
                        {
                          r
                            .player
                            .name
                        }
                      </span>
                    </Link>

                    <TagList
                      tags={
                        r
                          .player
                          .tags
                      }
                    />

                    <span className="ml-auto text-sm font-semibold tabular-nums">
                      {
                        r.points
                      }
                    </span>
                  </li>
                ),
              )}
          </ol>
        </section>

        <div className="grid gap-3">
          <SoonCard
            icon={Crown}
            title={t(
              "proTitle",
            )}
            text={t(
              "proText",
            )}
          />

          <SoonCard
            icon={
              GraduationCap
            }
            title={t(
              "academyTitle",
            )}
            text={t(
              "academyText",
            )}
          />
        </div>
      </div>

      <Separator className="bg-border/60" />

      <section
        className="flex flex-col gap-3"
        aria-label={t(
          "recent",
        )}
      >
        <div className="flex items-center justify-between">
          <h2 className="mk-section-title">
            {t(
              "recent",
            )}
          </h2>

          <span className="text-muted-foreground text-xs tabular-nums">
            {t(
              "count",
              {
                n: recent.length,
              },
            )}
          </span>
        </div>

        {recent.length ===
        0 ? (
          <p className="border-border/70 bg-card/35 text-muted-foreground rounded-lg border px-4 py-6 text-center text-sm">
            {t(
              "noMatches",
            )}
          </p>
        ) : (
          <div className="grid gap-3 @2xl/main:grid-cols-2 @5xl/main:grid-cols-3">
            {recent.map(
              (m) => (
                <MatchCard
                  key={
                    m.id
                  }
                  match={
                    m
                  }
                  meId={
                    meId
                  }
                  href={`/app/match?id=${m.id}`}
                />
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function SoonCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Crown;
  title: string;
  text: string;
}) {
  const c =
    useTranslations(
      "common",
    );

  return (
    <div className="border-border/70 bg-card/25 flex min-w-0 items-start gap-3 rounded-lg border border-dashed p-3 @sm/main:p-4">
      <span className="bg-sidebar-accent ring-sidebar-border grid size-9 shrink-0 place-items-center rounded-md ring-1">
        <Icon
          className="text-muted-foreground size-[18px]"
          strokeWidth={
            1.75
          }
          aria-hidden
        />
      </span>

      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold">
          {title}

          <span className="text-muted-foreground inline-flex items-center gap-1 text-[10px] font-medium tracking-wide uppercase">
            <Lock
              className="size-3"
              aria-hidden
            />{" "}
            {c(
              "comingSoon",
            )}
          </span>
        </p>

        <p className="text-muted-foreground mt-0.5 text-sm">
          {text}
        </p>
      </div>
    </div>
  );
}