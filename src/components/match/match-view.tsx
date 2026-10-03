"use client";

import { ArrowLeft, Swords } from "lucide-react";
import { useTranslations } from "next-intl";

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

  if (m.status === "MAP_VETO") return <VetoBoard m={m} players={players} meId={meId} readOnly={readOnly} />;

  const shortId = `#${m.id.replace(/[^0-9a-f]/g, "").slice(0, 6)}`;

  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-5">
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

      {/* Largo: resumo + times à esquerda, chat fixo à direita com a altura da tela. Celular: resumo, chat, times. */}
      <div className="grid min-w-0 gap-4 @5xl/main:grid-cols-[minmax(0,400px)_minmax(0,1fr)] @5xl/main:grid-rows-[auto_1fr]">
        <div className="min-w-0 @5xl/main:col-start-1 @5xl/main:row-start-1">
          <MatchRail m={m} players={players} meId={meId} readOnly={readOnly} />
        </div>
        <div className="h-[min(70dvh,560px)] min-w-0 @5xl/main:sticky @5xl/main:top-[calc(var(--header-height)+1rem)] @5xl/main:col-start-2 @5xl/main:row-span-2 @5xl/main:row-start-1 @5xl/main:h-[calc(100dvh-var(--header-height)-2rem)] @5xl/main:self-start">
          <RoomChat m={m} players={players} meId={meId} chat={chat} readOnly={readOnly} />
        </div>
        <div className="grid min-w-0 content-start gap-3 md:grid-cols-2 @5xl/main:col-start-1 @5xl/main:row-start-2 @5xl/main:grid-cols-1">
          <TeamList players={players} meId={meId} ids={m.teams.A} team="A" strength={m.strength.A} hostId={m.hostId} highlight={m.winner === "A"} />
          <TeamList players={players} meId={meId} ids={m.teams.B} team="B" strength={m.strength.B} hostId={m.hostId} highlight={m.winner === "B"} />
        </div>
      </div>
    </div>
  );
}
