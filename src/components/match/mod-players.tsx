"use client";

import { Search } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { findPlayersAction, updatePlayerAction } from "@/app/[locale]/app/(shell)/mod/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RANKS, rankImg, type RankSlug } from "@/lib/game-data";
import { BADGES,badgeLabel } from "@/lib/game/badges";
import { ModUnplayed } from "./mod-unplayed";

type Found = Awaited<ReturnType<typeof findPlayersAction>>[number];
const day = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export function ModPlayers() {
  const en = useLocale() === "en";
  const [unplayed, setUnplayed] = useState(false);
  const t = useTranslations("mod");
  const [q, setQ] = useState("");
  const [list, setList] = useState<Found[]>([]);
  const [pending, start] = useTransition();

  const search = () => start(async () => setList(await findPlayersAction(q)));

  return (
    <section className="flex flex-col gap-3" aria-label={t("players")}>
      <div className="flex flex-wrap gap-2">
        <Button variant={!unplayed ? "default" : "outline"} aria-pressed={!unplayed} onClick={() => setUnplayed(false)}>{en ? "Manage players" : "Gerenciar jogadores"}</Button>
        <Button variant={unplayed ? "default" : "outline"} aria-pressed={unplayed} onClick={() => setUnplayed(true)}>{en ? "Never played" : "Nunca jogaram"}</Button>
      </div>
      {unplayed ? <ModUnplayed /> : <>
      <form className="relative" onSubmit={(e) => (e.preventDefault(), search())}>
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("playerSearch")} className="h-11 pl-9" />
      </form>
      {list.length === 0 ? (
        <p className="border-border/70 bg-card/35 text-muted-foreground rounded-lg border px-4 py-6 text-center text-sm">{pending ? "…" : t("playerHint")}</p>
      ) : (
        <ul className="border-border/70 divide-border/50 flex flex-col divide-y overflow-hidden rounded-lg border">
          {list.map((p) => (
            <PlayerRow key={p.id} p={p} onSaved={search} />
          ))}
        </ul>
      )}
      </>}
    </section>
  );
}

function PlayerRow({ p, onSaved }: { p: Found; onSaved: () => void }) {
  const t = useTranslations("mod");
  const [tags, setTags] = useState<string[]>(p.tags);
  const [rank, setRank] = useState(p.rank);
  const [ban, setBan] = useState(day(p.bannedUntil));
  const [pending, start] = useTransition();
  const toggle = (tag: string) => setTags((x) => (x.includes(tag) ? x.filter((y) => y !== tag) : [...x, tag]));

  const save = () =>
    start(async () => {
      await updatePlayerAction(p.id, { tags, rank, bannedUntil: ban || null });
      toast.success(t("saved"));
      onSaved();
    });

  return (
    <li className="bg-card/25 flex flex-col gap-3 px-3 py-3 @3xl/main:flex-row @3xl/main:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Image src={rankImg(rank as RankSlug)} alt="" width={28} height={28} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{p.name}</p>
          <p className="text-muted-foreground truncate text-xs tabular-nums">
            {p.mrId ?? "—"}
            {p.rankSource === "manual" ? ` · ${t("manualRank")}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {BADGES.map((tag) => (
          <label key={tag} className="flex min-h-11 items-center gap-1.5 text-sm">
            <Checkbox checked={tags.includes(tag)} onCheckedChange={() => toggle(tag)} /> {badgeLabel(tag)}
          </label>
        ))}
        <select
          aria-label={t("rankLabel")}
          value={rank}
          onChange={(e) => setRank(e.target.value)}
          className="border-input bg-muted h-11 rounded-md border px-2 text-sm"
        >
          {RANKS.map((r) => (
            <option key={r.slug} value={r.slug}>
              {r.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm">
          {t("banUntil")}
          <input type="date" value={ban} onChange={(e) => setBan(e.target.value)} className="border-input bg-muted h-11 rounded-md border px-2 text-sm" />
        </label>
        {ban ? (
          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setBan("")}>
            {t("unban")}
          </Button>
        ) : null}
        <Button size="sm" className="min-h-11" disabled={pending} onClick={save}>
          {t("save")}
        </Button>
      </div>
    </li>
  );
}
