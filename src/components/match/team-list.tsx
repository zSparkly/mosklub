"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";

import { NovatoBadge } from "@/components/player/novato-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";
import { rankImg, rankLabel } from "@/lib/game-data";
import type { PublicPlayer, Team } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import {teamDisplay} from "@/lib/game/team-display";
import {ROLE_LABELS} from "@/lib/game/player-roles";
import type {PlayerRole} from "@/lib/game/types";

import { TagList } from "./tag-badge";

export function TeamList({
  players,
  meId,
  ids,
  team,
  strength,
  hostId,
  highlight,
  assignedRoles,
  standings,
}: {
  players: Record<string, PublicPlayer>;
  meId: string;
  ids: string[];
  team: Team;
  strength: number;
  hostId?: string | null;
  highlight?: boolean;
  assignedRoles?: Record<string, string>;
  standings?: Record<string, {points:number;position:number|null}>;
}) {
  const t = useTranslations("veto");
  const c = useTranslations("common");

  return (
    <section
      className={cn(
        "border-border/70 bg-card/35 flex min-w-0 flex-col overflow-hidden rounded-lg border",
        highlight && "border-primary/50",
      )}
      aria-label={team === "A" ? c("teamA") : c("teamB")}
    >
      <header className="border-border/60 flex items-center justify-between gap-2 border-b px-3 py-2">
        <span className="font-display text-sm font-bold uppercase">
          {team === "A" ? c("teamA") : c("teamB")}
        </span>

        <span className="text-muted-foreground text-xs">
          {t("strength")}{" "}
          <b className="text-foreground tabular-nums">
            {Math.round(strength)}
          </b>
        </span>
      </header>

      <ul className="divide-border/40 flex flex-col divide-y">
        {teamDisplay(ids,players,assignedRoles).map(({id,role,flex,specialization}) => {
          const p = players[id];

          if (!p) {
            return null;
          }

          const me = id === meId;
          const gameName = p.officialName?.trim() || p.name;

          return (
            <li
              key={id}
              className={cn(
                "flex min-w-0 flex-wrap items-center gap-2.5 px-3 py-2",
                me && "bg-primary/10",
              )}
            >
              <Image
                src={rankImg(p.rank)}
                alt={rankLabel(p.rank)}
                width={26}
                height={26}
              />

              <Avatar className="size-7 ring-1 ring-border/60">
                <AvatarImage src={`/api/profile/${encodeURIComponent(id)}/avatar`} alt="" className="object-cover" />
                <AvatarFallback className="text-[10px] font-semibold">{gameName.slice(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>

              <Link
                href={`/app/profile/${me ? "me" : id}`}
                className="inline-flex min-w-0 items-center text-sm font-medium hover:underline"
              >
                <span className="truncate" title={gameName}>{gameName}</span>
              </Link>

              {p.inMd10 ? <NovatoBadge /> : null}

              <span className="text-brand-400 text-[10px] font-semibold uppercase">{ROLE_LABELS[specialization as PlayerRole] ?? (flex ? `FLEX · ${role}` : role)}</span>

              {me ? (
                <span className="text-brand-400 text-[10px] font-semibold uppercase">
                  {t("you")}
                </span>
              ) : null}

              {hostId === id ? (
                <span className="text-accent-400 text-[10px] font-semibold uppercase">
                  host
                </span>
              ) : null}

              {standings?.[id] && <span className="text-muted-foreground inline-flex items-center gap-2 rounded-md border border-border/60 bg-black/15 px-2 py-1 text-xs tabular-nums">
                <span title={t("leaderboardPosition")} className="text-brand-300 font-semibold">{standings[id].position ? `#${standings[id].position}` : t("unranked")}</span>
                <span className="text-foreground font-semibold">{t("platformPoints", {n:standings[id].points})}</span>
              </span>}
              <span className="ml-auto">
                <TagList tags={p.selectedTag ? [p.selectedTag] : []} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
