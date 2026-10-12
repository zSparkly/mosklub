"use client";

import { ArrowLeft, Swords } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Link } from "@/i18n/navigation";
import type { ModInfo } from "@/lib/db/queries";
import type { ChatLine, LiveMatch, PublicPlayer } from "@/lib/game/types";
import { useLive } from "@/lib/live/store";

import { MatchRail } from "./match-rail";
import { MatchStatusBadge } from "./match-status-badge";
import { ResultBanner } from "./result-banner";
import { RoomChat } from "./room-chat";
import { TeamList } from "./team-list";
import { VetoBoard } from "./veto-board";
import { DiscordVoiceLink } from "./discord-voice";

const FINISHED = new Set(["COMPLETED", "UNDER_REVIEW", "INVALIDATED", "CANCELLED"]);

export type FixedMatch = { match: LiveMatch; players: Record<string, PublicPlayer>; chat: ChatLine[]; mod: ModInfo };

/** Sem `fixed`: partida ao vivo do socket. Com `fixed`: partida antiga, só leitura. */
export function MatchView({ fixed, meId: fixedMe }: { fixed?: FixedMatch; meId?: string }) {
  const t = useTranslations("veto");
  const r = useTranslations("room");
  const live = useLive((d) => d.s);
  const liveChat = useLive((d) => d.chat);
  const m = fixed ? fixed.match : live?.match ?? null;
  const players = fixed ? fixed.players : live?.players ?? {};
  const chat = fixed ? fixed.chat : liveChat;
  const meId = fixedMe ?? live?.me.id ?? "";
  const readOnly = Boolean(fixed);
  const [standings,setStandings]=useState<{matchId:string;rows:Record<string,{points:number;position:number|null}>}|null>(null);
  const standingsId=m && m.maps.length ? m.id : null;
  useEffect(()=>{
    if (!standingsId) return;
    const controller=new AbortController();
    let busy=false;
    const refresh=async()=>{
      if(busy)return;
      busy=true;
      try {
        const response=await fetch(`/api/match/${encodeURIComponent(standingsId)}/standings`,{signal:controller.signal,cache:"no-store"});
        if(response.ok){const rows=await response.json();if(!controller.signal.aborted)setStandings({matchId:standingsId,rows});}
      }catch{/* Keep last successful standings on a temporary network failure. */}
      finally{busy=false;}
    };
    void refresh();
    const timer=setInterval(()=>void refresh(),30_000);
    return()=>{controller.abort();clearInterval(timer);};
  },[standingsId,m?.status]);
  const standingsRows=standings?.matchId===m?.id?standings?.rows:undefined;

  if (!m || m.maps.length === 0) {
    return (
      <Empty className="border-border/70 bg-card/35 border py-16">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Swords aria-hidden />
          </EmptyMedia>
          <EmptyTitle>{t("empty")}</EmptyTitle>
          <EmptyDescription>{t("emptyText")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link href="/app">{t("back")}</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (m.status === "MAP_VETO") return <><p className="text-sm font-semibold">{m.number ? `#${m.number}` : "—"} <MatchStatusBadge status={m.status} /></p><DiscordVoiceLink matchId={m.id} /><VetoBoard standings={standingsRows} m={m} players={players} meId={meId} readOnly={readOnly} /></>;

  const shortId = m.number ? `#${m.number}` : "—";

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-5">
      {!readOnly && !FINISHED.has(m.status) && m.playerIds.includes(meId) ? <DiscordVoiceLink matchId={m.id} /> : null}
      <div className="flex items-center justify-between gap-3">
        <Link href="/app" className="text-brand-400 hover:text-brand-300 inline-flex items-center gap-1.5 text-sm font-semibold">
          <ArrowLeft className="size-4" aria-hidden /> {r("back")}
        </Link>
        <span className="text-muted-foreground flex items-center gap-2 text-xs font-semibold">
          {r("match", { id: shortId })}
          <MatchStatusBadge status={m.status} />
        </span>
      </div>

      {FINISHED.has(m.status) && m.playerIds.includes(meId) ? (
        <ResultBanner m={m} meId={meId} points={readOnly ? null : live?.me.points ?? null} mod={fixed?.mod} />
      ) : null}

      {/* Duas colunas iguais em cima e embaixo: resumo alinha com o Time A, chat com o Time B. */}
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <MatchRail m={m} players={players} meId={meId} readOnly={readOnly} />
        <div className="relative h-[min(65dvh,520px)] min-w-0 md:h-auto md:min-h-[420px]">
          <div className="absolute inset-0">
            <RoomChat m={m} players={players} meId={meId} chat={chat} readOnly={readOnly} />
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <TeamList standings={standingsRows} players={players} meId={meId} ids={m.teams.A} team="A" strength={m.strength.A} hostId={m.hostId} highlight={m.winner === "A"} assignedRoles={m.assignedRoles} />
        <TeamList standings={standingsRows} players={players} meId={meId} ids={m.teams.B} team="B" strength={m.strength.B} hostId={m.hostId} highlight={m.winner === "B"} assignedRoles={m.assignedRoles} />
      </div>
    </div>
  );
}
