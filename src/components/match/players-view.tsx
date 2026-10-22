"use client";

import { Gamepad2, Search, Shield, Tag as TagIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { FilterSelect } from "./filter-select";
import { PlayerCard } from "./player-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { RANKS } from "@/lib/game-data";
import type { LeaderRow } from "@/lib/game/types";
import { matchesPlayerSearch } from "@/lib/player-search";
import {PLAYER_ROLES,ROLE_LABELS} from "@/lib/game/player-roles";

export function PlayersView({ rows, meId, relationships }: { rows: LeaderRow[]; meId: string; relationships: Record<string, "FRIENDS" | "OUTGOING" | "INCOMING"> }) {
  const t = useTranslations("players");
  const pr = useTranslations("profile");
  const [q, setQ] = useState("");
  const [rank, setRank] = useState("all");
  const [role, setRole] = useState("all");
  const [tag, setTag] = useState("all");

  const filtered = rows.filter((r) => {
    const p = r.player;
    if (rank !== "all" && p.rank !== rank) return false;
    if (role !== "all" && !(p.playRoles ?? [p.playRole]).some(r => r === role)) return false;
    if (tag !== "all" && !p.tags.includes(tag as "PRO")) return false;
    return matchesPlayerSearch(p, q);
  });
  const reset = () => (setQ(""), setRank("all"), setRole("all"), setTag("all"));

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="mk-page-title">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="relative">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-11 pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect icon={Shield} value={rank} onChange={setRank} options={[{ value: "all", label: t("allRanks") }, ...RANKS.map((r) => ({ value: r.slug, label: r.label }))]} />
          <FilterSelect
            icon={Gamepad2}
            value={role}
            onChange={setRole}
            options={[{ value: "all", label: t("allRoles") }, ...PLAYER_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))]}
          />
          <FilterSelect icon={TagIcon} value={tag} onChange={setTag} options={[{ value: "all", label: "Tags" }, { value: "PRO", label: "PRO" }, { value: "MSK", label: "MSK" }]} />
        </div>
      </div>

      <Separator className="bg-border/60" />

      <section className="flex flex-col gap-3" aria-label={t("title")}>
        <div className="flex items-center justify-between">
          <h2 className="mk-section-title">{t("title")}</h2>
          <span className="text-muted-foreground text-xs tabular-nums">{t("count", { n: filtered.length })}</span>
        </div>
        {filtered.length === 0 ? (
          <div className="border-border/70 bg-card/35 flex flex-col items-center gap-3 rounded-lg border px-4 py-12 text-center">
            <p className="text-muted-foreground text-sm">{t("empty")}</p>
            <Button variant="outline" size="sm" onClick={reset}>
              {t("clear")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 @2xl/main:grid-cols-2 @5xl/main:grid-cols-3 @7xl/main:grid-cols-4">
            {filtered.map((r) => (
              <PlayerCard key={r.player.id} row={r} meId={meId} friendship={relationships[r.player.id]} allowFriendRequest />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
