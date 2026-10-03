"use client";

import { Archive, Ban, ShieldAlert, Users } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { MatchStatusBadge } from "./match-status-badge";
import { MetricsStrip } from "./metrics-strip";
import { ModPlayers } from "./mod-players";
import { ModReview } from "./mod-review";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mapInfo } from "@/lib/game-data";
import type { ModInfo } from "@/lib/db/queries";
import type { LiveMatch, MatchStatus, PublicPlayer } from "@/lib/game/types";

type Bucket = "UNDER_REVIEW" | "COMPLETED" | "INVALIDATED" | "CANCELLED" | "PLAYERS";

export function ModView({
  review,
  recent,
  players,
  mod,
}: {
  review: LiveMatch[];
  recent: LiveMatch[];
  players: Record<string, PublicPlayer>;
  mod: Record<string, ModInfo>;
}) {
  const t = useTranslations("mod");
  const locale = useLocale();
  const [bucket, setBucket] = useState<Bucket>("UNDER_REVIEW");
  const [openId, setOpenId] = useState<string | null>(null);

  const byStatus = useMemo(() => {
    const of = (st: MatchStatus) => recent.filter((m) => m.status === st);
    return { UNDER_REVIEW: review, COMPLETED: of("COMPLETED"), INVALIDATED: of("INVALIDATED"), CANCELLED: of("CANCELLED"), PLAYERS: [] as LiveMatch[] };
  }, [review, recent]);
  const all = [...review, ...recent];
  const open = openId ? all.find((m) => m.id === openId) ?? null : null;

  const rows = byStatus[bucket];

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-2 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between @3xl/main:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="mk-page-title">{t("title")}</h1>
          <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
        </div>
        <MetricsStrip
          items={[
            { label: t("review"), value: byStatus.UNDER_REVIEW.length, icon: ShieldAlert, tone: "text-warning" },
            { label: t("completed"), value: byStatus.COMPLETED.length, icon: Archive },
            { label: t("invalidated"), value: byStatus.INVALIDATED.length, icon: Ban, tone: "text-danger" },
          ]}
        />
      </div>

      <Tabs value={bucket} onValueChange={(v) => setBucket(v as Bucket)}>
        <TabsList>
          <TabsTrigger value="UNDER_REVIEW">
            {t("review")}
            {byStatus.UNDER_REVIEW.length ? <span className="bg-warning ml-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-black">{byStatus.UNDER_REVIEW.length}</span> : null}
          </TabsTrigger>
          <TabsTrigger value="COMPLETED">{t("completed")}</TabsTrigger>
          <TabsTrigger value="INVALIDATED">{t("invalidated")}</TabsTrigger>
          <TabsTrigger value="CANCELLED">{t("cancelled")}</TabsTrigger>
          <TabsTrigger value="PLAYERS">
            <Users className="size-3.5" aria-hidden /> {t("players")}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {bucket === "PLAYERS" ? <ModPlayers /> : null}

      <div className={bucket === "PLAYERS" ? "hidden" : "border-border/70 overflow-hidden rounded-lg border"}>
        <Table>
          <TableHeader>
            <TableRow className="bg-(--dash-s2) hover:bg-(--dash-s2)">
              <TableHead>{t("match")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("registered")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("votes")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("date")}</TableHead>
              <TableHead className="text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground py-10 text-center">
                  {t("empty")}
                </TableCell>
              </TableRow>
            ) : (
              rows.slice(0, 25).map((m) => {
                const map = m.selectedMap ? mapInfo(m.selectedMap) : null;
                const va = Object.values(m.resultVotes).filter((v) => v === "A").length;
                return (
                  <TableRow key={m.id} className="cursor-pointer" onClick={() => setOpenId(m.id)}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="relative size-9 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
                          {map?.image ? <Image src={map.image} alt="" fill sizes="36px" className="object-cover" /> : null}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{map?.name.split(": ").pop()}</p>
                          <div className="flex items-center gap-1.5">
                            <MatchStatusBadge status={m.status} />
                            {m.reviewReason ? <span className="text-warning text-[11px] font-medium">{t(`reason_${m.reviewReason}`)}</span> : null}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{m.winner ? t("teamWon", { team: m.winner }) : "—"}</TableCell>
                    <TableCell className="text-muted-foreground hidden tabular-nums md:table-cell">
                      A {va} · B {Object.keys(m.resultVotes).length - va}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden tabular-nums md:table-cell">
                      {new Date(m.finishedAt ?? m.createdAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant={m.status === "UNDER_REVIEW" ? "default" : "secondary"} className="h-8">
                        {t("open")}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <ModReview m={open} players={players} mod={open ? mod[open.id] : undefined} onClose={() => setOpenId(null)} />
    </div>
  );
}
