"use client";

import { Award, Info } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { rankImg, rankLabel } from "@/lib/game-data";
import type { LeaderRow } from "@/lib/game/types";
import { cn } from "@/lib/utils";

import { TagList } from "./tag-badge";


export function LeaderboardTable({
  live,
  seasonName,
  closed,
  meId,
}: {
  live: LeaderRow[];
  seasonName: string;
  closed: { id: number; name: string; rows: LeaderRow[] }[];
  meId: string;
}) {
  const t = useTranslations("leaderboard");
  return (
    <Tabs defaultValue="live" className="gap-4">
      <TabsList>
        <TabsTrigger value="live">
          {seasonName} <span className="bg-success ml-1.5 size-1.5 rounded-full" aria-hidden />
        </TabsTrigger>
        {closed.map((c) => (
          <TabsTrigger key={c.id} value={String(c.id)}>
            {c.name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="live" className="flex flex-col gap-3">
        <Note icon={Award} text={t("rewardNote")} />
        {live.length ? <Board rows={live} meId={meId} showRecord /> : <Note icon={Info} text={t("emptySeason")} />}
      </TabsContent>
      {closed.map((c) => (
        <TabsContent key={c.id} value={String(c.id)} className="flex flex-col gap-3">
          <Note icon={Info} text={t("resetNote")} />
          <Board rows={c.rows} meId={meId} showRecord />
        </TabsContent>
      ))}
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

function Board({ rows, meId, showRecord = false }: { rows: LeaderRow[]; meId: string; showRecord?: boolean }) {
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
            const me = r.player.id === meId;
            const msk = r.player.tags.includes("MSK");
            const inTop = r.position <= 12;
            return (
              <TableRow key={r.player.id} className={cn(me && "bg-primary/10 hover:bg-primary/15", r.rewardEligible && "[&>td:first-child]:border-l-2 [&>td:first-child]:border-l-primary")}>
                <TableCell className={cn("text-center font-display font-bold tabular-nums", r.position <= 3 ? "text-brand-300" : "text-muted-foreground")}>{r.position}</TableCell>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Image src={rankImg(r.player.rank)} alt={rankLabel(r.player.rank)} width={26} height={26} />
                    <Avatar className="size-7 ring-1 ring-border/60">
                      <AvatarImage src={`/api/profile/${encodeURIComponent(r.player.id)}/avatar`} alt="" className="object-cover" />
                      <AvatarFallback className="text-[10px] font-semibold">{r.player.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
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
