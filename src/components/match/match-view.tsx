"use client";

import { ArrowLeft, Swords } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Link } from "@/i18n/navigation";
import { currentMatch, USER_ID } from "@/lib/sim/engine";
import { useDemo } from "@/stores/demo-store";

import { MatchRail } from "./match-rail";
import { MatchStatusBadge } from "./match-status-badge";
import { ResultBanner } from "./result-banner";
import { RoomChat } from "./room-chat";
import { TeamList } from "./team-list";
import { VetoBoard } from "./veto-board";

const FINISHED = new Set(["COMPLETED", "UNDER_REVIEW", "INVALIDATED", "CANCELLED"]);

export function MatchView({ id }: { id?: string }) {
  const t = useTranslations("veto");
  const r = useTranslations("room");
  const s = useDemo((d) => d.s);
  const m = id ? s.matches[id] ?? null : currentMatch(s);

  if (!m || m.status === "READY_CHECK") {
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

  if (m.status === "MAP_VETO") return <VetoBoard s={s} m={m} />;

  const shortId = `#${m.id.replace(/[^0-9]/g, "").slice(-6)}`;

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

      {FINISHED.has(m.status) && m.playerIds.includes(USER_ID) ? <ResultBanner s={s} m={m} /> : null}

      <div className="grid min-w-0 gap-4 @5xl/main:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <MatchRail s={s} m={m} />
        <RoomChat s={s} m={m} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <TeamList players={s.players as never} meId={USER_ID} ids={m.teams.A} team="A" strength={m.strength.A} hostId={m.hostId} highlight={m.winner === "A"} />
        <TeamList players={s.players as never} meId={USER_ID} ids={m.teams.B} team="B" strength={m.strength.B} hostId={m.hostId} highlight={m.winner === "B"} />
      </div>
    </div>
  );
}
