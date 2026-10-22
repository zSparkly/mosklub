"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { rankImg, rankLabel } from "@/lib/game-data";
import { lordImg, profileHeroName } from "@/lib/profile-heroes";
import type { LeaderRow } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import {ROLE_LABELS} from "@/lib/game/player-roles";

import { TagList } from "./tag-badge";
import { PlayerFriendButton } from "./player-friend-button";

export function PlayerCard({ row, meId, friendship, allowFriendRequest = false }: { row: LeaderRow; meId: string; friendship?: "FRIENDS" | "OUTGOING" | "INCOMING"; allowFriendRequest?: boolean }) {
  const t = useTranslations("players");
  const pr = useTranslations("profile");
  const p = row.player;
  const me = p.id === meId;
  const profileHref = `/app/profile/${me ? "me" : p.id}`;

  return (
    <Card className={cn("mk-interactive-card relative isolate gap-0 overflow-hidden rounded-lg border-border/70 py-0 shadow-none", me && "border-primary/50")}>
      <Link href={profileHref} aria-label={`${t("view")}: ${p.name}`} className="absolute inset-0 z-10 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
      {p.bannerUrl && <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{
        backgroundImage: `linear-gradient(rgba(8, 5, 12, 0.70), rgba(8, 5, 12, 0.86)), url("${p.bannerUrl}")`,
        backgroundPosition: "center", backgroundSize: "cover", backgroundRepeat: "no-repeat",
      }} />}
      <CardHeader className="flex flex-row items-center justify-between gap-2.5 border-b border-border/60 px-3 py-2 pb-2!">
        <span className={cn("font-display text-sm font-bold tabular-nums", row.position > 0 && row.position <= 3 ? "text-brand-300" : "text-muted-foreground")}>
          {row.position ? t("position", { n: row.position }) : "—"}
        </span>
        <span className="flex items-center gap-1.5">
          {me ? <span className="text-brand-400 text-[10px] font-semibold uppercase">{t("you")}</span> : null}
          <TagList tags={p.tags} />
        </span>
      </CardHeader>

      <CardContent className="flex flex-col gap-3 px-3 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-background/35 grid size-14 shrink-0 place-items-center rounded-md">
            <Image src={rankImg(p.rank)} alt="" width={50} height={50} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-base font-bold">{p.name}</p>
            <p className="text-sm font-semibold">{rankLabel(p.rank)}</p>
            <p className="text-muted-foreground text-xs">{(p.playRoles ?? [p.playRole]).map(r => ROLE_LABELS[r]).join(" / ")}</p>
          </div>
          <Avatar className="size-16 rounded-lg ring-1 ring-border/60">
            <AvatarImage src={`/api/profile/${encodeURIComponent(p.id)}/avatar`} alt="" className="object-cover" />
            <AvatarFallback className="rounded-lg text-xl font-semibold">{p.name.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </div>

        <dl className="border-border/60 grid grid-cols-3 gap-2 border-t pt-3">
          {[
            [t("points"), row.points],
            [t("record"), `${row.wins}/${row.losses}`],
            [t("matches"), row.wins + row.losses],
          ].map(([label, value]) => (
            <div key={String(label)} className="min-w-0">
              <dt className="text-muted-foreground text-2xs leading-none">{label}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex gap-1.5">
          {p.favoriteHeroes.map((h) => (
            <Image key={h} src={lordImg(h)} alt={profileHeroName(h)} title={profileHeroName(h)} width={36} height={36} className="ring-border size-9 shrink-0 rounded-md object-contain ring-1" />
          ))}
        </div>
      </CardContent>

      <CardFooter className="border-border/60 pointer-events-none relative z-20 flex-wrap justify-between gap-2 border-t px-3 py-2.5 [&>*]:pointer-events-auto">
        {allowFriendRequest && !me ? <PlayerFriendButton playerId={p.id} initialRelationship={friendship} /> : <span />}
        <Button asChild size="sm" variant={me ? "default" : "secondary"} className="h-9 gap-1.5">
          <Link href={profileHref}>
            {t("view")} <ArrowRight className="size-4" aria-hidden />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
