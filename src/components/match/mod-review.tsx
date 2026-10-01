"use client";

import { AlertTriangle, Ban, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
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
import { confirmMatch, invalidateMatch } from "@/lib/sim/engine";
import type { DemoState, Match, Team } from "@/lib/sim/types";
import { cn } from "@/lib/utils";
import { useDemo } from "@/stores/demo-store";

import { MatchStatusBadge } from "./match-status-badge";

export function ModReview({ s, m, onClose }: { s: DemoState; m: Match | null; onClose: () => void }) {
  const t = useTranslations("mod");
  const c = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const act = useDemo((d) => d.act);
  const [reason, setReason] = useState("");

  const votes = (team: Team) => (m ? Object.values(m.resultVotes).filter((v) => v === team).length : 0);
  const map = m?.selectedMap ? mapInfo(m.selectedMap) : null;
  const canAct = m && (m.status === "COMPLETED" || m.status === "UNDER_REVIEW");

  function doInvalidate() {
    if (!m || !reason.trim()) return;
    act((st, n) => invalidateMatch(st, n, m.id, reason));
    toast.success(t("done", { n: m.playerIds.length }), { action: { label: t("seeBoard"), onClick: () => router.push("/app/leaderboard") } });
    setReason("");
    onClose();
  }

  return (
    <Sheet open={Boolean(m)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="bg-surface-2 w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
        {m ? (
          <>
            <SheetHeader className="border-border/60 border-b p-4">
              <SheetTitle className="flex items-center gap-2">
                {t("detail")} <MatchStatusBadge status={m.status} />
              </SheetTitle>
              <SheetDescription>
                {map?.name} · {new Date(m.finishedAt ?? m.createdAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 p-4">
              {m.flagged ? (
                <p className="border-warning/40 bg-warning/10 text-warning flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium">
                  <AlertTriangle className="size-4" aria-hidden /> {t("flagged")}
                </p>
              ) : null}

              <section className="flex flex-col gap-2">
                <p className="mk-section-title">{t("print")}</p>
                {m.evidence ? (
                  <div className="border-border/70 relative aspect-video overflow-hidden rounded-lg border">
                    <Image src={m.evidence} alt={t("print")} fill sizes="512px" className="object-cover" unoptimized={m.evidence.startsWith("data:")} />
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">—</p>
                )}
              </section>

              <section className="flex flex-col gap-2">
                <p className="mk-section-title">{t("votesBy")}</p>
                {(["A", "B"] as const).map((team) => {
                  const n = votes(team);
                  const isWinner = m.winner === team;
                  return (
                    <div key={team} className="flex items-center gap-3">
                      <span className={cn("w-16 text-sm font-semibold", isWinner && "text-success")}>{team === "A" ? c("teamA") : c("teamB")}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/6">
                        <span className={cn("block h-full", isWinner ? "bg-success" : "bg-primary/70")} style={{ width: `${(n / 12) * 100}%` }} />
                      </div>
                      <span className="w-10 text-right text-sm tabular-nums">{n}/12</span>
                    </div>
                  );
                })}
                <p className="text-muted-foreground text-sm">
                  {t("registered")}: <b className="text-foreground">{m.winner ? t("teamWon", { team: m.winner }) : "—"}</b>
                </p>
              </section>

              {m.invalidation ? (
                <p className="border-danger/40 bg-danger/10 text-danger rounded-lg border px-3 py-2 text-sm">
                  {t("invalidatedInfo", {
                    mod: s.players[m.invalidation.by]?.name ?? "mod",
                    when: new Date(m.invalidation.at).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
                    reason: m.invalidation.reason,
                  })}
                </p>
              ) : null}

              {canAct ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  {m.status === "UNDER_REVIEW" ? (
                    <Button
                      variant="outline"
                      className="min-h-11 flex-1 gap-1.5"
                      onClick={() => {
                        act((st, n) => confirmMatch(st, n, m.id));
                        toast.success(t("confirmed"));
                        onClose();
                      }}
                    >
                      <CheckCircle2 className="size-4" aria-hidden /> {t("confirm")}
                    </Button>
                  ) : null}
                  <AlertDialog>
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
                        <Button variant="destructive" disabled={!reason.trim()} onClick={doInvalidate}>
                          {t("doInvalidate")}
                        </Button>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
