"use client";

import { Ban, CheckCircle2, UserX } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "@/i18n/navigation";
import { mapInfo } from "@/lib/game-data";
import { invalidateAction, penaltyAction, resolveAction } from "@/app/[locale]/app/(shell)/mod/actions";
import type { ModInfo } from "@/lib/db/queries";
import type { LiveMatch, PublicPlayer, Team } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { moderateAbandonment } from "@/lib/live/socket";

import { MatchStatusBadge } from "./match-status-badge";

export function ModReview({
  m,
  players,
  mod,
  onClose,
  canInvalidate,
}: {
  m: LiveMatch | null;
  players: Record<string, PublicPlayer>;
  mod?: ModInfo;
  onClose: () => void;
  canInvalidate: boolean;
}) {
  const t = useTranslations("mod");
  const c = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [quitter, setQuitter] = useState("");
  const [pending, start] = useTransition();

  const votes = (team: Team | "DRAW") => (m ? Object.values(m.resultVotes).filter((v) => v === team).length : 0);
  const map = m?.selectedMap ? mapInfo(m.selectedMap) : null;
  const canAct = m && (m.status === "COMPLETED" || m.status === "UNDER_REVIEW");

  function run(fn: () => Promise<{ ok: boolean; n?: number }>, okMsg: (n?: number) => string) {
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(okMsg(r.n), { action: { label: t("seeBoard"), onClick: () => router.push("/app/leaderboard") } });
      else toast.error(t("failed"));
      setReason("");
      setQuitter("");
      router.refresh();
      onClose();
    });
  }
  const doInvalidate = () => m && reason.trim() && run(() => invalidateAction(m.id, reason), (n) => t("done", { n: n ?? 0 }));

  return (
    <Sheet open={Boolean(m)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="bg-surface-2 w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {m ? (
          <>
            <SheetHeader className="border-border/60 border-b p-4">
              <SheetTitle className="flex items-center gap-2">
                  {t("detail")} {m.number ? `#${m.number}` : ""} <MatchStatusBadge status={m.status} />
              </SheetTitle>
              <SheetDescription>
                {map?.name} · {new Date(m.finishedAt ?? m.createdAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 p-4">
              {m.reviewReason ? (
                <p className="border-warning/40 bg-warning/10 text-warning rounded-lg border px-3 py-2 text-sm font-medium">{t(`reason_${m.reviewReason}`)}</p>
              ) : null}

              <section className="flex flex-col gap-2">
                <p className="mk-section-title">{t("print")}</p>
                {m.evidence ? <p className="text-sm text-muted-foreground">{locale === "pt-BR" ? "Enviado por: " : "Submitted by: "}{m.evidenceBy ? (players[m.evidenceBy]?.officialName || players[m.evidenceBy]?.name || m.evidenceBy) : (locale === "pt-BR" ? "Não registrado (partida antiga)" : "Not recorded (older match)")}{m.evidenceAt ? ` · ${new Date(m.evidenceAt).toLocaleString(locale)}` : ""}</p> : null}
                {m.evidence ? (
                  <div className="border-border/70 relative aspect-video overflow-hidden rounded-lg border">
                    {/* eslint-disable-next-line @next/next/no-img-element -- print servido pelo game */}
                    <img src={`/rt/evidence/${m.evidence}`} alt={t("print")} className="size-full object-contain" />
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">—</p>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <p className="mk-section-title">{t("votesBy")}</p>
                {(["A", "B", "DRAW"] as const).map((team) => {
                  const n = votes(team);
                  const isWinner = m.winner === team;
                  return (
                    <div key={team} className="flex items-center gap-3">
                      <span className={cn("w-16 text-sm font-semibold", isWinner && "text-success")}>{team === "DRAW" ? (locale === "en" ? "Draw" : "Empate") : team === "A" ? c("teamA") : c("teamB")}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/6">
                        <span className={cn("block h-full", isWinner ? "bg-success" : "bg-primary/70")} style={{ width: `${(n / 12) * 100}%` }} />
                      </div>
                      <span className="w-10 text-right text-sm tabular-nums">{n}/12</span>
                    </div>
                  );
                })}
                <p className="text-muted-foreground text-sm">
                  {t("registered")}: <b className="text-foreground">{m.draw ? (locale === "en" ? "Draw" : "Empate") : m.winner ? t("teamWon", { team: m.winner }) : "—"}</b>
                </p>
              </section>

              {m.status === "INVALIDATED" && mod?.at ? (
                <p className="border-danger/40 bg-danger/10 text-danger rounded-lg border px-3 py-2 text-sm">
                  {t("invalidatedInfo", {
                    mod: (mod.by && players[mod.by]?.name) || "mod",
                    when: new Date(mod.at).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
                    reason: mod.reason ?? "",
                  })}
                </p>
              ) : null}

              <section className="flex flex-col gap-2">
                <p className="mk-section-title">{t("quit")}</p>
                <div className="flex gap-2">
                  <select
                    aria-label={t("quit")}
                    value={quitter}
                    onChange={(e) => setQuitter(e.target.value)}
                    className="border-input bg-muted h-11 min-w-0 flex-1 rounded-md border px-3 text-sm"
                  >
                    <option value="">{t("quitPick")}</option>
                    {m.playerIds.map((id) => (
                      <option key={id} value={id}>
                        {players[id]?.name ?? id}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    className="min-h-11 gap-1.5"
                    disabled={!quitter || pending}
                    onClick={() => run(() => m.status === "IN_PROGRESS" ? moderateAbandonment(m.id, quitter) : penaltyAction(m.id, quitter), () => t("quitDone"))}
                  >
                    <UserX className="size-4" aria-hidden /> {t("quitApply")}
                  </Button>
                </div>
              </section>

              {canAct ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  {m.status === "UNDER_REVIEW"
                    ? (["A", "B"] as const).map((team) => (
                        <Button
                          key={team}
                          variant="outline"
                          className="min-h-11 flex-1 gap-1.5"
                          disabled={pending}
                          onClick={() => run(() => resolveAction(m.id, team), () => t("confirmed"))}
                        >
                          <CheckCircle2 className="size-4" aria-hidden /> {t("winnerIs", { team })}
                        </Button>
                      ))
                    : null}
                  {canInvalidate ? <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="min-h-11 flex-1 gap-1.5">
                        <Ban className="size-4" aria-hidden /> {t("invalidate")}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t("dialogTitle")}</AlertDialogTitle>
                        <AlertDialogDescription>{t("dialogText")}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="reason">{t("reason")}</Label>
                        <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reasonPlaceholder")} maxLength={200} />
                      </div>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                        <Button variant="destructive" disabled={!reason.trim() || pending} onClick={doInvalidate}>
                          {t("doInvalidate")}
                        </Button>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog> : null}
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
