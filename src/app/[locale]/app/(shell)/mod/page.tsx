"use client";

import { AlertTriangle, Archive, Ban, Shield, ShieldAlert } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { MatchStatusBadge } from "@/components/match/match-status-badge";
import { MetricsStrip } from "@/components/match/metrics-strip";
import { ModReview } from "@/components/match/mod-review";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mapInfo } from "@/lib/game-data";
import { setFlag } from "@/lib/sim/engine";
import type { MatchStatus } from "@/lib/sim/types";
import { useDemo } from "@/stores/demo-store";

type Bucket = "UNDER_REVIEW" | "COMPLETED" | "INVALIDATED";

export default function ModPage() {
  const t = useTranslations("mod");
  const locale = useLocale();
  const s = useDemo((d) => d.s);
  const act = useDemo((d) => d.act);
  const [bucket, setBucket] = useState<Bucket>("UNDER_REVIEW");
  const [openId, setOpenId] = useState<string | null>(null);

  const byStatus = useMemo(() => {
    const list = Object.values(s.matches).sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt));
    const of = (st: MatchStatus) => list.filter((m) => m.status === st);
    return { UNDER_REVIEW: of("UNDER_REVIEW"), COMPLETED: of("COMPLETED"), INVALIDATED: of("INVALIDATED") };
  }, [s.matches]);

  if (!s.flags.modView) {
    return (
      <Empty className="border-border/70 bg-card/35 border py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Shield aria-hidden />
          </EmptyMedia>
          <EmptyTitle>{t("locked")}</EmptyTitle>
          <EmptyDescription>{t("lockedText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={() => act((st, n) => setFlag(st, n, "modView", true))}>{t("enable")}</Button>
        </EmptyContent>
      </Empty>
    );
  }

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
        </TabsList>
      </Tabs>

      <div className="border-border/70 overflow-hidden rounded-lg border">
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
                            {m.flagged ? <AlertTriangle className="text-warning size-3.5" aria-label={t("flagged")} /> : null}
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

      <ModReview s={s} m={openId ? s.matches[openId] ?? null : null} onClose={() => setOpenId(null)} />
    </div>
  );
}
