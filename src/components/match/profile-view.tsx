"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";

import { Link } from "@/i18n/navigation";
import { heroImg, heroName, mapInfo, rankImg, rankLabel } from "@/lib/game-data";
import { leaderboard, USER_ID } from "@/lib/sim/engine";
import type { DemoState, Match } from "@/lib/sim/types";
import { cn } from "@/lib/utils";

import { TagList } from "./tag-badge";

export function ProfileView({ s, id }: { s: DemoState; id: string }) {
  const t = useTranslations("profile");
  const locale = useLocale();
  const { user: clerkUser } = useUser();
  const pid = id === "me" ? USER_ID : id;
  const p = s.players[pid];
  const row = useMemo(() => leaderboard(s).find((r) => r.player.id === pid), [s, pid]);
  const history = useMemo(
    () =>
      Object.values(s.matches)
        .filter((m) => m.playerIds.includes(pid) && ["COMPLETED", "UNDER_REVIEW", "INVALIDATED", "CANCELLED"].includes(m.status))
        .sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt)),
    [s.matches, pid],
  );

  if (!p) return <p className="text-muted-foreground">{t("notFound")}</p>;
  const avatar = pid === USER_ID ? clerkUser?.imageUrl : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <section className="border-border/70 bg-card/35 relative overflow-hidden rounded-lg border p-4 md:p-6">
        <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-primary/15 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <div className="bg-(--dash-s3) ring-border grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl ring-1">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar do Clerk
              <img src={avatar} alt="" className="size-full object-cover" />
            ) : (
              <span className="font-display text-3xl font-bold">{p.name.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{t("official")}</p>
            <h1 className="mk-page-title flex flex-wrap items-center gap-2">
              {p.name} <TagList tags={p.tags} />
            </h1>
            {p.nickname ? (
              <p className="text-muted-foreground text-sm">
                {t("nickname")}: <span className="text-foreground">@{p.nickname}</span>
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="border-(--dash-divider) bg-(--dash-s2) inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm">
                <Image src={rankImg(p.rank)} alt="" width={22} height={22} />
                <span className="text-muted-foreground text-xs">{t("rank")}</span>
                <b>{rankLabel(p.rank)}</b>
              </span>
              <span className="border-(--dash-divider) bg-(--dash-s2) inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm">
                <span className="text-muted-foreground text-xs">{t("role")}</span>
                <b>{t(`roles.${p.role}`)}</b>
              </span>
            </div>
          </div>
          <dl className="border-border/70 bg-card/35 flex w-fit overflow-hidden rounded-lg border">
            {[
              [t("points"), row?.points ?? 1000],
              [t("position"), row ? `#${row.position}` : "—"],
              [t("record"), row ? `${row.wins}/${row.losses}` : "0/0"],
            ].map(([label, value], i) => (
              <div key={String(label)} className={cn("flex flex-col items-center px-4 py-2", i > 0 && "border-border/60 border-l")}>
                <dt className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="mk-section-title">{t("heroes")}</h2>
        <div className="grid grid-cols-3 gap-3 sm:max-w-md">
          {p.favoriteHeroes.map((h) => (
            <div key={h} className="border-border/70 bg-card/35 group flex flex-col items-center gap-2 rounded-lg border p-3 transition-colors hover:border-primary/50">
              <Image src={heroImg(h)} alt="" width={72} height={72} className="rounded-lg transition-transform duration-300 group-hover:scale-105" />
              <span className="truncate text-xs font-semibold">{heroName(h)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="mk-section-title">{t("history")}</h2>
        {history.length === 0 ? (
          <p className="border-border/70 bg-card/35 text-muted-foreground rounded-lg border px-4 py-6 text-center text-sm">{t("empty")}</p>
        ) : (
          <ul className="border-border/70 divide-border/50 flex flex-col divide-y overflow-hidden rounded-lg border">
            {history.map((m) => (
              <HistoryRow key={m.id} s={s} m={m} pid={pid} locale={locale} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function HistoryRow({ s, m, pid, locale }: { s: DemoState; m: Match; pid: string; locale: string }) {
  const t = useTranslations("profile");
  const map = m.selectedMap ? mapInfo(m.selectedMap) : null;
  const team = m.teams.A.includes(pid) ? "A" : "B";
  const delta = m.deltas?.[pid];
  const kind =
    m.status === "INVALIDATED" ? "invalidated" : m.status === "CANCELLED" ? "cancelled" : m.status === "UNDER_REVIEW" ? "review" : m.winner === team ? "win" : "loss";
  const mod = m.invalidation ? s.players[m.invalidation.by]?.name ?? "mod" : "";
  const href = m.id === s.currentMatchId ? "/app/match" : `/app/match?id=${m.id}`;

  return (
    <li className={cn("bg-card/25 flex items-center gap-3 px-3 py-2.5", kind === "invalidated" && "opacity-75")}>
      <span className="relative size-10 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
        {map?.image ? <Image src={map.image} alt="" fill sizes="40px" className={cn("object-cover", kind === "invalidated" && "grayscale")} /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-semibold", kind === "invalidated" && "line-through decoration-danger")}>
          {map?.name ?? "—"} · <span className={kind === "win" ? "text-success" : kind === "loss" ? "text-danger" : "text-muted-foreground"}>{t(kind)}</span>
        </p>
        <p className="text-muted-foreground truncate text-xs">
          {m.invalidation
            ? `${t("invalidatedBy", { mod, when: new Date(m.invalidation.at).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) })} · ${t("reason", { reason: m.invalidation.reason })}`
            : new Date(m.finishedAt ?? m.createdAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
      {delta !== undefined && kind !== "cancelled" ? (
        <span className={cn("font-display text-sm font-bold tabular-nums", kind === "invalidated" ? "text-muted-foreground line-through" : delta >= 0 ? "text-success" : "text-danger")}>
          {delta >= 0 ? "+" : ""}
          {delta}
        </span>
      ) : null}
      <Link href={href} className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-semibold">
        {t("open")} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </li>
  );
}
