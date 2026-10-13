"use client";

import { useAuth } from "@clerk/nextjs";
import { AlertTriangle, CalendarClock, Copy, LockKeyhole, Map as MapIcon, MoveRight, Send, Timer, Upload, Users } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { mapInfo, rankForScore, rankImg, rankLabel } from "@/lib/game-data";
import { dodgeCost } from "@/lib/game/dodge";
import { teamOf, unlockAt } from "@/lib/game/match";
import type { LiveMatch, PublicPlayer, Team } from "@/lib/game/types";
import { send } from "@/lib/live/socket";
import { uploadEvidence } from "@/lib/live/upload";
import { mmss, useServerNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

import { MatchStatusBadge } from "./match-status-badge";
import { DodgeButton } from "./dodge-button";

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

export function MatchRail({
  m,
  players,
  meId,
  readOnly = false,
}: {
  m: LiveMatch & { voteCount?: Record<Team | "DRAW", number> };
  players: Record<string, PublicPlayer>;
  meId: string;
  readOnly?: boolean;
}) {
  const t = useTranslations("room");
  const r = useTranslations("result");
  const c = useTranslations("common");
  const locale = useLocale();
  const { getToken } = useAuth();
  const now = useServerNow(250);
  const file = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [uploading, setUploading] = useState(false);
  const map = m.selectedMap ? mapInfo(m.selectedMap) : null;
  const mine = teamOf(m, meId);
  const other: Team = mine === "A" ? "B" : "A";
  const host = m.hostId ? players[m.hostId] : null;
  const isHost = m.hostId === meId;
  const live = m.status === "IN_PROGRESS";
  const creating = m.status === "LOBBY_CREATING";
  const elapsed = m.startedAt ? now - m.startedAt : 0;
  const unlockIn = unlockAt(m) - now;
  const unlocked = live && unlockIn <= 0;
  const votes = (team: Team | "DRAW") => m.voteCount?.[team] ?? Object.values(m.resultVotes).filter((v) => v === team).length;
  const myVote = m.resultVotes[meId];
  const penalty = mine ? dodgeCost(m, meId) : 0;

  async function onFile(f?: File) {
    if (!f) return;
    setUploading(true);
    try {
      await uploadEvidence(f, await getToken());
      toast.success(r("printSent"));
    } catch (e) {
      toast.error(r(`printError.${["too_large", "not_image", "not_allowed"].includes((e as Error).message) ? (e as Error).message : "generic"}`));
    } finally {
      setUploading(false);
      if (file.current) file.current.value = "";
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {!readOnly && <DodgeButton m={m} meId={meId} />}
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
            <span className="font-mono tabular-nums">
              {m.startedAt ? mmss(live ? elapsed : (m.finishedAt ?? m.startedAt) - m.startedAt) : "—"}
            </span>
          </Tile>
        </div>

        <div className="border-(--dash-divider) bg-(--dash-s2) grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border px-3 py-3">
          <TeamCell m={m} team="A" mine={mine} label={c("teamA")} />
          <MoveRight className="text-primary size-5" aria-hidden />
          <TeamCell m={m} team="B" mine={mine} label={c("teamB")} />
        </div>
      </section>

      {!readOnly && (creating || live) && (
        <section className={cn("border-border/70 bg-card/35 flex flex-col gap-3 rounded-lg border p-3", creating && isHost && !m.lobbyCode && "border-2 border-red-500 bg-red-950/40 ring-2 ring-red-500/30")}>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <MapIcon className="text-brand-400 size-4" aria-hidden /> {t("lobby")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Tile icon={Users} label={t("host")}>
              {isHost ? t("you") : host?.name ?? "—"}
            </Tile>
            <div className="border-(--dash-divider) bg-(--dash-s2) min-w-0 rounded-lg border px-3 py-2.5">
              <p className="text-ink-faint text-[11px] font-semibold tracking-[0.1em] uppercase">{t("code")}</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold tracking-wider">{m.lobbyCode ?? "—"}</span>
                {m.lobbyCode ? (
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
                ) : null}
              </div>
            </div>
          </div>
          {creating && isHost ? (
            <form
              data-host-controls
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (code.trim()) send("match:code", code.trim());
              }}
            >
              <label htmlFor="lobby-code" className="text-muted-foreground text-xs">
                <strong className="mb-2 block text-base text-red-400">{locale === "en" ? "YOU ARE THE HOST — send the room name!" : "VOCÊ É O HOST — envie o nome da sala!"}</strong>
                {t("codeHost")}
              </label>
              <div className="flex gap-2">
                <Input
                  id="lobby-code"
                  autoFocus
                  required
                  minLength={3}
                  value={code}
                  onChange={(e) => setCode(e.target.value.slice(0, 60))}
                  maxLength={60}
                  placeholder={t("roomNamePlaceholder")}
                  className="h-11 min-w-0 flex-1 font-mono tracking-wider"
                />
                <Button type="submit" className="h-11 gap-1.5" disabled={code.trim().length < 3}>
                  <Send className="size-4" aria-hidden /> {t("codeSend")}
                </Button>
              </div>
            </form>
          ) : creating ? (
            <p className="text-muted-foreground text-xs">
              {t("codeWaiting")}
              {m.lobbyDeadline ? <span className="ml-1 font-mono tabular-nums">· {mmss(m.lobbyDeadline - now)}</span> : null}
            </p>
          ) : null}
          <p className="text-warning flex items-start gap-1.5 text-xs">
            <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden /> {t("quitWarn", { pts: Math.abs(penalty) })}
          </p>
        </section>
      )}

      {!readOnly && live && (
        <section className="border-border/70 bg-card/35 flex flex-col gap-3 rounded-lg border p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{r("title")}</p>
            {!unlocked && m.startedAt !== null ? (
              <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
                <LockKeyhole className="size-3.5" aria-hidden /> {r("locked", { time: mmss(unlockIn) })}
              </span>
            ) : null}
          </div>
          {!unlocked ? (
            <div className="flex flex-col gap-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
                <span className="bg-primary block h-full transition-[width] duration-300" style={{ width: `${Math.min(100, (elapsed / m.lockMs) * 100)}%` }} />
              </div>
              <p className="text-muted-foreground text-xs">{r("lockedText", { time: mmss(m.lockMs) })}</p>
            </div>
          ) : (
            <>
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{r("vote")}</p>
              <div className="grid grid-cols-3 gap-2">
                {(["A", "B", "DRAW"] as const).map((team) => {
                  const n = votes(team);
                  return (
                    <button
                      key={team}
                      type="button"
                      aria-pressed={myVote === team}
                      onClick={() => send("match:vote", team)}
                      className={cn(
                        "relative flex min-h-11 flex-col items-start gap-1 overflow-hidden rounded-lg border px-3 py-2.5 text-left transition-colors",
                        myVote === team ? "border-primary bg-primary/12" : "border-(--dash-divider) bg-(--dash-s2) hover:border-primary/50",
                      )}
                    >
                      <span className="text-sm font-bold">{team === "DRAW" ? (locale === "en" ? "Draw" : "Empate") : team === "A" ? c("teamA") : c("teamB")}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {r("votes")}: {n}/12
                      </span>
                      <span className="bg-primary/70 absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform duration-300" style={{ transform: `scaleX(${n / 12})` }} />
                    </button>
                  );
                })}
              </div>
              {myVote && <Button variant="outline" onClick={() => send("match:vote", null)}>{r("clearVote")}</Button>}
              <p className="text-muted-foreground text-xs">{locale === "en" ? "Draw: 7 votes and a screenshot. No points gained or lost." : "Empate: 7 votos e um print. Ninguém ganha ou perde pontos."}</p>
              <input ref={file} type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
              {m.evidence ? (
                <>
                <div className="border-(--dash-divider) relative aspect-video overflow-hidden rounded-lg border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- print servido pelo game */}
                  <img src={`/rt/evidence/${m.evidence}`} alt={r("print")} className="size-full object-contain" />
                </div>
                {m.evidenceBy === meId && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="outline">{locale === "en" ? "Remove screenshot" : "Remover print"}</Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{locale === "en" ? "Remove this screenshot?" : "Remover este print?"}</AlertDialogTitle>
                        <AlertDialogDescription>{locale === "en" ? "You can upload the correct image afterwards. Votes will be kept. Completed matches cannot be changed here." : "Depois você poderá enviar a imagem correta. Os votos serão mantidos. Partidas concluídas não podem ser alteradas aqui."}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{locale === "en" ? "Keep" : "Manter"}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => { if (file.current) file.current.value = ""; send("match:evidence-remove", m.evidence); }}>{locale === "en" ? "Remove" : "Remover"}</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                </>
              ) : (
                <Button variant="outline" disabled={uploading} onClick={() => file.current?.click()} className="h-11 gap-1.5">
                  <Upload className="size-4" /> {uploading ? r("uploading") : r("upload")}
                </Button>
              )}
              <p className="text-muted-foreground text-xs">{r("needs")}</p>
            </>
          )}
        </section>
      )}

      {!readOnly && (creating || live) && (
        <section className={cn("flex flex-col gap-2", m.cancelYes.length > 0 && "border-border/70 bg-card/35 rounded-lg border p-3")}>
          {m.cancelYes.length > 0 ? (
            <>
              <p className="text-sm font-semibold tabular-nums">{t("cancel.progress", { n: m.cancelYes.length })}</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/6">
                <span className="bg-warning block h-full transition-[width] duration-500" style={{ width: `${Math.min(100, (m.cancelYes.length / 8) * 100)}%` }} />
              </div>
            </>
          ) : null}
          {!m.cancelYes.includes(meId) ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="text-muted-foreground hover:text-foreground h-11 w-full">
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
                  <AlertDialogAction onClick={() => send("match:cancel")}>{t("cancel.confirm")}</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </section>
      )}
    </div>
  );
}

function TeamCell({ m, team, mine, label }: { m: LiveMatch; team: Team; mine: Team | null; label: string }) {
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
