"use client";

import { Award, Info } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { rankImg, rankLabel } from "@/lib/game-data";
import { leaderboard, rewardSlots, USER_ID } from "@/lib/sim/engine";
import type { DemoState, Player } from "@/lib/sim/types";
import { cn } from "@/lib/utils";

import { TagList } from "./tag-badge";

type Row = { player: Player; points: number; wins?: number; losses?: number; position: number; rewardEligible: boolean };

export function LeaderboardTable({ s }: { s: DemoState }) {
  const t = useTranslations("leaderboard");
  const live = useMemo(() => leaderboard(s), [s]);
  const closed = useMemo<Row[]>(() => {
    const rows = s.season0.map((r) => ({ player: s.players[r.playerId], points: r.points })).filter((r) => r.player);
    const slots = rewardSlots(rows.map((r) => r.player));
    return rows.map((r, i) => ({ ...r, position: i + 1, rewardEligible: slots.has(i) }));
  }, [s]);

  return (
    <Tabs defaultValue="s1" className="gap-4">
      <TabsList>
        <TabsTrigger value="s1">
          {t("season1")} <span className="bg-success ml-1.5 size-1.5 rounded-full" aria-hidden />
        </TabsTrigger>
        <TabsTrigger value="s0">{t("season0")}</TabsTrigger>
      </TabsList>
      <TabsContent value="s1" className="flex flex-col gap-3">
        <Note icon={Award} text={t("rewardNote")} />
        <Board rows={live} showRecord />
      </TabsContent>
      <TabsContent value="s0" className="flex flex-col gap-3">
        <Note icon={Info} text={t("resetNote")} />
        <Board rows={closed} />
      </TabsContent>
    </Tabs>
  );
}

function Note({ icon: Icon, text }: { icon: typeof Info; text: string }) {
  return (
    <p className="border-border/70 bg-card/35 text-muted-foreground flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm">
      <Icon className="text-brand-400 mt-0.5 size-4 shrink-0" aria-hidden /> {text}
    </p>
  );
}

function Board({ rows, showRecord = false }: { rows: Row[]; showRecord?: boolean }) {
  const t = useTranslations("leaderboard");
  return (
    <div className="border-border/70 overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="bg-(--dash-s2) hover:bg-(--dash-s2)">
            <TableHead className="w-12 text-center">{t("pos")}</TableHead>
            <TableHead>{t("player")}</TableHead>
            <TableHead className="text-right">{t("points")}</TableHead>
            {showRecord ? <TableHead className="hidden text-right sm:table-cell">{t("record")}</TableHead> : null}
            <TableHead className="hidden md:table-cell">{t("reward")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => {
            const me = r.player.id === USER_ID;
            const msk = r.player.tags.includes("MSK");
            const inTop = r.position <= 12;
            return (
              <TableRow key={r.player.id} className={cn(me && "bg-primary/10 hover:bg-primary/15", r.rewardEligible && "[&>td:first-child]:border-l-2 [&>td:first-child]:border-l-primary")}>
                <TableCell className={cn("text-center font-display font-bold tabular-nums", r.position <= 3 ? "text-brand-300" : "text-muted-foreground")}>{r.position}</TableCell>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Image src={rankImg(r.player.rank)} alt={rankLabel(r.player.rank)} width={26} height={26} />
                    <Link href={`/app/profile/${me ? "me" : r.player.id}`} className="inline-flex min-w-0 items-center font-medium hover:underline">
                      <span className="truncate">{r.player.name}</span>
                    </Link>
                    {me ? <span className="text-brand-400 text-[10px] font-semibold uppercase">{t("you")}</span> : null}
                    <TagList tags={r.player.tags} />
                  </div>
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{r.points}</TableCell>
                {showRecord ? (
                  <TableCell className="text-muted-foreground hidden text-right tabular-nums sm:table-cell">
                    {r.wins ?? 0}/{r.losses ?? 0}
                  </TableCell>
                ) : null}
                <TableCell className="hidden md:table-cell">
                  {r.rewardEligible ? (
                    <span className="text-brand-300 inline-flex items-center gap-1 text-xs font-semibold">
                      <Award className="size-3.5" aria-hidden /> {t("eligible")}
                    </span>
                  ) : msk && inTop ? (
                    <span className="text-muted-foreground text-xs">{t("notEligible")}</span>
                  ) : null}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
