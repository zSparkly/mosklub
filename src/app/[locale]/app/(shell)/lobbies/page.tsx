"use client";

import { Activity, Archive, Layers, Map as MapIcon, Search, ShieldAlert, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { FilterSelect } from "@/components/match/filter-select";
import { MatchCard } from "@/components/match/match-card";
import { MetricsStrip } from "@/components/match/metrics-strip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { mapInfo } from "@/lib/game-data";
import { USER_ID } from "@/lib/sim/engine";
import type { MatchStatus } from "@/lib/sim/types";
import { useDemo } from "@/stores/demo-store";

const PAGE = 12;
const ACTIVE: MatchStatus[] = ["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"];
const STATUSES: MatchStatus[] = ["IN_PROGRESS", "COMPLETED", "UNDER_REVIEW", "INVALIDATED", "CANCELLED"];

export default function LobbiesPage() {
  const t = useTranslations("lobbies");
  const st = useTranslations("dashboard.status");
  const s = useDemo((d) => d.s);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [mode, setMode] = useState("all");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(0);

  const all = useMemo(
    () => Object.values(s.matches).filter((m) => m.status !== "READY_CHECK").sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt)),
    [s.matches],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((m) => {
      const map = m.selectedMap ? mapInfo(m.selectedMap) : null;
      if (status !== "all" && (status === "IN_PROGRESS" ? !ACTIVE.includes(m.status) : m.status !== status)) return false;
      if (mode !== "all" && map?.mode !== mode) return false;
      if (mine && !m.playerIds.includes(USER_ID)) return false;
      if (!needle) return true;
      return (map?.name.toLowerCase().includes(needle) ?? false) || m.playerIds.some((id) => s.players[id]?.name.toLowerCase().includes(needle));
    });
  }, [all, q, status, mode, mine, s.players]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = filtered.slice(current * PAGE, current * PAGE + PAGE);
  const count = (pred: (st: MatchStatus) => boolean) => all.filter((m) => pred(m.status)).length;
  const reset = () => (setQ(""), setStatus("all"), setMode("all"), setMine(false), setPage(0));

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-2 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between @3xl/main:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="mk-page-title">{t("title")}</h1>
          <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
        </div>
        <MetricsStrip
          items={[
            { label: t("active"), value: count((x) => ACTIVE.includes(x)), icon: Activity, tone: "text-accent-400" },
            { label: t("completed"), value: count((x) => x === "COMPLETED"), icon: Archive },
            { label: t("review"), value: count((x) => x === "UNDER_REVIEW"), icon: ShieldAlert, tone: "text-warning" },
            { label: t("total"), value: all.length, icon: Layers },
          ]}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="relative">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} placeholder={t("search")} className="h-11 pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            icon={Activity}
            value={status}
            onChange={(v) => (setStatus(v), setPage(0))}
            options={[{ value: "all", label: t("allStatus") }, ...STATUSES.map((x) => ({ value: x, label: st(x) }))]}
          />
          <FilterSelect
            icon={MapIcon}
            value={mode}
            onChange={(v) => (setMode(v), setPage(0))}
            options={[{ value: "all", label: t("allModes") }, ...["Domination", "Convoy", "Convergence"].map((x) => ({ value: x, label: x }))]}
          />
          <label className="border-input flex h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm @sm/main:h-9">
            <SlidersHorizontal className="text-muted-foreground size-4" strokeWidth={1.75} aria-hidden />
            {t("onlyMine")}
            <Switch checked={mine} onCheckedChange={(v) => (setMine(v), setPage(0))} />
          </label>
        </div>
      </div>

      <Separator className="bg-border/60" />

      <section className="flex flex-col gap-3" aria-label={t("list")}>
        <div className="flex items-center justify-between">
          <h2 className="mk-section-title">{t("list")}</h2>
          <span className="text-muted-foreground text-xs tabular-nums">
            {filtered.length ? t("range", { from: current * PAGE + 1, to: current * PAGE + slice.length, total: filtered.length }) : ""}
          </span>
        </div>
        {slice.length === 0 ? (
          <div className="border-border/70 bg-card/35 flex flex-col items-center gap-3 rounded-lg border px-4 py-12 text-center">
            <p className="text-muted-foreground text-sm">{t("empty")}</p>
            <Button variant="outline" size="sm" onClick={reset}>
              {t("clear")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 @2xl/main:grid-cols-2 @5xl/main:grid-cols-3">
            {slice.map((m) => (
              <MatchCard key={m.id} match={m} href={m.id === s.currentMatchId ? "/app/match" : `/app/match?id=${m.id}`} />
            ))}
          </div>
        )}
        {pages > 1 ? (
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
              {t("prev")}
            </Button>
            <span className="text-muted-foreground text-xs tabular-nums">
              {current + 1}/{pages}
            </span>
            <Button variant="outline" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              {t("next")}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
