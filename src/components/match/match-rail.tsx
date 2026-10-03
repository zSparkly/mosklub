"use client";

import { AlertTriangle, CalendarClock, Copy, ImageUp, LockKeyhole, Map as MapIcon, MoveRight, Timer, Upload, Users } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { mapInfo, rankForScore, rankImg, rankLabel } from "@/lib/game-data";
import { imageToDataUrl } from "@/lib/image-data-url";
import { quitPenalty } from "@/lib/game/elo";
import { LOCK_MS, requestCancel, unlockAt, uploadEvidence, USER_ID, userTeam, voteResult } from "@/lib/sim/engine";
import type { DemoState, Match, Team } from "@/lib/sim/types";
import { mmss, useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { useDemo } from "@/stores/demo-store";

import { MatchStatusBadge } from "./match-status-badge";

function Tile({ icon: Icon, label, children, className }: { icon: typeof Timer; label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("border-(--dash-divider) bg-(--dash-s2) min-w-0 rounded-lg border px-3 py-2.5", className)}>
      <p className="text-ink-faint flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
        <Icon className="text-brand-400 size-3.5" aria-hidden /> {label}
      </p>
      <div className="mt-1 truncate text-sm font-semibold">{children}</div>
    </div>
  );
}

export function MatchRail({ s, m }: { s: DemoState; m: Match }) {
  const t = useTranslations("room");
  const r = useTranslations("result");
  const c = useTranslations("common");
  const locale = useLocale();
  const act = useDemo((d) => d.act);
  const now = useNow(250);
  const file = useRef<HTMLInputElement>(null);
  const map = m.selectedMap ? mapInfo(m.selectedMap) : null;
  const mine = userTeam(m);
  const other: Team = mine === "A" ? "B" : "A";
  const host = m.hostId ? s.players[m.hostId] : null;
  const live = m.status === "IN_PROGRESS";
  const elapsed = m.startedAt ? now - m.startedAt : 0;
  const unlockIn = unlockAt(m) - now;
  const unlocked = live && unlockIn <= 0;
  const votes = (team: Team) => Object.values(m.resultVotes).filter((v) => v === team).length;
  const myVote = m.resultVotes[USER_ID];
  const penalty = mine ? quitPenalty(m.strength[mine], m.strength[other]) : 0;

  async function onFile(f?: File) {
    if (!f) return;
    const url = await imageToDataUrl(f);
    act((st, n) => uploadEvidence(st, n, url));
    toast.success(r("printSent"));
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <section className="border-border/70 bg-card/35 flex flex-col gap-3 rounded-lg border p-3">
        <div className="flex items-center gap-3">
          <span className="relative size-12 shrink-0 overflow-hidden rounded-md ring-1 ring-border">
            {map?.image ? <Image src={map.image} alt="" fill sizes="48px" className="object-cover" /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-base font-bold">{map?.name ?? "—"}</p>
            <p className="text-muted-foreground text-xs">{map?.mode} · 6v6</p>
          </div>
          <MatchStatusBadge status={m.status} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Tile icon={CalendarClock} label={t("started")}>
            {m.startedAt ? new Date(m.startedAt).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : "—"}
          </Tile>
          <Tile icon={Timer} label={t("elapsed")}>
            <span className="font-mono tabular-nums">{m.startedAt ? mmss(elapsed) : "—"}</span>
          </Tile>
        </div>

        <div className="border-(--dash-divider) bg-(--dash-s2) grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border px-3 py-3">
          <TeamCell m={m} team="A" mine={mine} label={c("teamA")} />
          <MoveRight className="text-primary size-5" aria-hidden />
          <TeamCell m={m} team="B" mine={mine} label={c("teamB")} />
        </div>
      </section>

      {(m.status === "LOBBY_CREATING" || live) && (
        <section className="border-border/70 bg-card/35 flex flex-col gap-3 rounded-lg border p-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <MapIcon className="text-brand-400 size-4" aria-hidden /> {t("lobby")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Tile icon={Users} label={t("host")}>
              {host?.name ?? "—"}
            </Tile>
            <div className="border-(--dash-divider) bg-(--dash-s2) min-w-0 rounded-lg border px-3 py-2.5">
              <p className="text-ink-faint text-[11px] font-semibold tracking-[0.1em] uppercase">{t("code")}</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold tracking-wider">{m.lobbyCode}</span>
                <button
                  type="button"
                  aria-label={t("copy")}
                  onClick={() => {
                    void navigator.clipboard?.writeText(m.lobbyCode ?? "");
                    toast.success(t("copied"));
                  }}
                  className="text-muted-foreground hover:text-foreground grid size-7 place-items-center rounded-md hover:bg-white/5"
                >
                  <Copy className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
          {m.status === "LOBBY_CREATING" ? <p className="text-muted-foreground text-xs">{t("creating")}</p> : null}
          <p className="text-warning flex items-start gap-1.5 text-xs">
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> {t("quitWarn", { pts: Math.abs(penalty) })}
          </p>
        </section>
      )}

      {live && (
        <section className="border-border/70 bg-card/35 flex flex-col gap-3 rounded-lg border p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{r("title")}</p>
            {!unlocked ? (
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <LockKeyhole className="size-3.5" aria-hidden /> {r("locked", { time: mmss(unlockIn) })}
              </span>
            ) : null}
          </div>
          {!unlocked ? (
            <div className="flex flex-col gap-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
                <span className="bg-primary block h-full transition-[width] duration-300" style={{ width: `${Math.min(100, (elapsed / LOCK_MS) * 100)}%` }} />
              </div>
              <p className="text-muted-foreground text-xs">{r("lockedText")}</p>
            </div>
          ) : (
            <>
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{r("vote")}</p>
              <div className="grid grid-cols-2 gap-2">
                {(["A", "B"] as const).map((team) => {
                  const n = votes(team);
                  return (
                    <button
                      key={team}
                      type="button"
                      aria-pressed={myVote === team}
                      onClick={() => act((st, now2) => voteResult(st, now2, team))}
                      className={cn(
                        "relative flex flex-col items-start gap-1 overflow-hidden rounded-lg border px-3 py-2.5 text-left transition-colors",
                        myVote === team ? "border-primary bg-primary/12" : "border-(--dash-divider) bg-(--dash-s2) hover:border-primary/50",
                      )}
                    >
                      <span className="text-sm font-bold">{team === "A" ? c("teamA") : c("teamB")}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {r("votes")}: {n}/12
                      </span>
                      <span className="bg-primary/70 absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform duration-300" style={{ transform: `scaleX(${n / 12})` }} />
                    </button>
                  );
                })}
              </div>
              <input ref={file} type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
              {m.evidence ? (
                <div className="border-(--dash-divider) relative aspect-video overflow-hidden rounded-lg border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL local */}
                  <img src={m.evidence} alt={r("print")} className="size-full object-cover" />
                  <Button size="sm" variant="secondary" onClick={() => file.current?.click()} className="absolute right-2 bottom-2 h-8 gap-1.5">
                    <ImageUp className="size-3.5" /> {r("change")}
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => file.current?.click()} className="h-11 gap-1.5">
                  <Upload className="size-4" /> {r("upload")}
                </Button>
              )}
              <p className="text-muted-foreground text-xs">{r("needs")}</p>
            </>
          )}
        </section>
      )}

      {(m.status === "LOBBY_CREATING" || live) && (
        <section className="border-border/70 bg-card/35 flex flex-col gap-2 rounded-lg border p-3">
          {m.cancel ? (
            <>
              <p className="text-sm font-semibold tabular-nums">{t("cancel.progress", { n: m.cancel.yes.length })}</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
                <span className="bg-warning block h-full transition-[width] duration-500" style={{ width: `${Math.min(100, (m.cancel.yes.length / 8) * 100)}%` }} />
              </div>
            </>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground h-10 justify-start">
                  {t("cancel.request")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("cancel.title")}</AlertDialogTitle>
                  <AlertDialogDescription>{t("cancel.text")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancel.keep")}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => act(requestCancel)}>{t("cancel.confirm")}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </section>
      )}
    </div>
  );
}


function TeamCell({ m, team, mine, label }: { m: Match; team: Team; mine: Team | null; label: string }) {
  const rank = rankForScore(m.strength[team]);
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <Image src={rankImg(rank)} alt="" width={44} height={44} className={mine === team ? undefined : "opacity-75"} />
      <span className={cn("text-[11px] font-semibold tracking-[0.1em] uppercase", mine === team ? "text-brand-400" : "text-ink-faint")}>{label}</span>
      <span className="text-xs font-semibold tabular-nums">
        {rankLabel(rank)} · {Math.round(m.strength[team])}
      </span>
    </div>
  );
}
