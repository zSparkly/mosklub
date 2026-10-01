"use client";

import { FastForward, FlaskConical, RotateCcw, Shield, UserX, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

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
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useRouter } from "@/i18n/navigation";
import { accelerate, currentMatch, forceMatch, setFlag } from "@/lib/sim/engine";
import { useDemo } from "@/stores/demo-store";

const HINT_KEY = "mosklub-demo-hint";

function Row({ icon: Icon, title, text, action }: { icon: typeof Zap; title: string; text: string; action: ReactNode }) {
  return (
    <div className="border-(--dash-divider) bg-(--dash-s2) flex items-center gap-3 rounded-lg border p-3">
      <span className="bg-primary/12 text-brand-300 grid size-9 shrink-0 place-items-center rounded-md">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-muted-foreground text-xs">{text}</p>
      </div>
      {action}
    </div>
  );
}

export function DemoPanel() {
  const t = useTranslations("demo");
  const router = useRouter();
  const s = useDemo((d) => d.s);
  const act = useDemo((d) => d.act);
  const reset = useDemo((d) => d.reset);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const m = currentMatch(s);
  const inProgress = m?.status === "IN_PROGRESS";

  useEffect(() => {
    try {
      if (!localStorage.getItem(HINT_KEY)) setHint(true);
    } catch {}
  }, []);

  function dismissHint() {
    setHint(false);
    try {
      localStorage.setItem(HINT_KEY, "1");
    } catch {}
  }

  return (
    <Sheet open={open} onOpenChange={(o) => (setOpen(o), o && dismissHint())}>
      <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
        {hint ? (
          <button
            type="button"
            onClick={dismissHint}
            className="border-primary/40 bg-surface-2 max-w-64 rounded-lg border px-3 py-2 text-left text-xs shadow-xl shadow-black/60 animate-in fade-in slide-in-from-bottom-2"
          >
            {t("hint")}
          </button>
        ) : null}
        <SheetTrigger asChild>
          <Button className="h-11 gap-2 rounded-full px-4 shadow-glow">
            <FlaskConical className="size-4" aria-hidden /> {t("button")}
          </Button>
        </SheetTrigger>
      </div>
      <SheetContent className="bg-surface-2 w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-border/60 border-b p-4">
          <SheetTitle className="flex items-center gap-2">
            <FlaskConical className="text-brand-400 size-5" aria-hidden /> {t("title")}
          </SheetTitle>
          <SheetDescription>{t("text")}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2 p-4">
          <Row
            icon={Zap}
            title={t("force")}
            text={t("forceText")}
            action={
              <Button size="sm" onClick={() => (act(forceMatch), setOpen(false))} disabled={Boolean(m && !["COMPLETED", "CANCELLED", "INVALIDATED", "UNDER_REVIEW"].includes(m.status))}>
                OK
              </Button>
            }
          />
          <Row
            icon={FastForward}
            title={t("accelerate")}
            text={inProgress ? t("accelerateText") : t("noMatch")}
            action={
              <Button size="sm" disabled={!inProgress} onClick={() => (act(accelerate), setOpen(false), router.push("/app/match"))}>
                OK
              </Button>
            }
          />
          <Row
            icon={UserX}
            title={t("decline")}
            text={t("declineText")}
            action={<Switch checked={s.flags.simulateDecline} onCheckedChange={(v) => act((st, n) => setFlag(st, n, "simulateDecline", v))} />}
          />
          <Row
            icon={Shield}
            title={t("mod")}
            text={t("modText")}
            action={<Switch checked={s.flags.modView} onCheckedChange={(v) => act((st, n) => setFlag(st, n, "modView", v))} />}
          />
          <AlertDialog>
            <Row
              icon={RotateCcw}
              title={t("reset")}
              text={t("resetText")}
              action={
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="outline">
                    OK
                  </Button>
                </AlertDialogTrigger>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("resetTitle")}</AlertDialogTitle>
                <AlertDialogDescription>{t("resetText")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                <AlertDialogAction onClick={() => (reset(), setOpen(false), router.replace("/app/onboarding"))}>{t("resetConfirm")}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SheetContent>
    </Sheet>
  );
}
