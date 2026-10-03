"use client";

import { Check, User } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePathname, useRouter } from "@/i18n/navigation";
import { READY_MS } from "@/lib/game/match";
import { send } from "@/lib/live/socket";
import { useLive } from "@/lib/live/store";
import { mmss, useServerNow } from "@/lib/use-now";
import { useTitleFlash } from "@/lib/use-title-flash";
import { cn } from "@/lib/utils";

const R = 54;
const C = 2 * Math.PI * R;

export function ReadyCheckModal() {
  const t = useTranslations("ready");
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const m = useLive((d) => d.s?.match ?? null);
  const meId = useLive((d) => d.s?.me.id);
  const now = useServerNow(250);
  const open = m?.status === "READY_CHECK";
  const alerted = useRef<string | null>(null);
  const status = m?.status;

  useTitleFlash(open, t("flash"));

  useEffect(() => {
    if (!open || !m || alerted.current === m.id) return;
    alerted.current = m.id;
    const audio = new Audio("/sounds/match-found.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {});
    if (document.hidden && typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(t("found"), { body: t("subtitle"), icon: "/brand/moska-logo.jpg" });
    }
  }, [open, m, t]);

  useEffect(() => {
    if (status === "MAP_VETO" && pathname !== "/app/match") router.push("/app/match");
  }, [status, pathname, router]);

  if (!m || !open) return null;

  const left = Math.max(0, m.readyDeadline - now);
  const progress = left / READY_MS;
  const ready = m.readyCount;
  const meReady = !!meId && m.readyIds.includes(meId);

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className="border-primary/40 bg-surface-2 overflow-hidden rounded-panel p-0 shadow-2xl shadow-black/70 sm:max-w-md"
      >
        <div className="relative flex flex-col items-center gap-5 px-6 pt-7 pb-6 text-center">
          <div className="relative">
            <DialogTitle className="font-display text-2xl font-bold uppercase">{t("found")}</DialogTitle>
            <DialogDescription className="text-muted-foreground mt-1 text-sm">{t("subtitle")}</DialogDescription>
          </div>

          <div className="relative grid size-36 place-items-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-white/8" />
              <circle
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - progress)}
                className={cn("transition-[stroke-dashoffset] duration-300 ease-linear", progress < 0.25 ? "text-danger" : "text-primary")}
              />
            </svg>
            <span className="font-display text-4xl font-bold tabular-nums">{mmss(left)}</span>
          </div>

          <div className="grid grid-cols-6 gap-2" role="img" aria-label={t("confirmed", { n: ready })}>
            {Array.from({ length: 12 }, (_, i) => {
              const lit = i < ready;
              return (
                <motion.span
                  key={i}
                  initial={false}
                  animate={lit && !reduceMotion ? { scale: [0.85, 1.08, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  className={cn(
                    "grid size-11 place-items-center rounded-md border transition-colors duration-300",
                    lit ? "border-primary/70 bg-primary/20 text-brand-300" : "border-line bg-white/4 text-ink-faint",
                  )}
                >
                  {lit ? <Check className="size-5" /> : <User className="size-5" />}
                </motion.span>
              );
            })}
          </div>

          <p className="text-sm font-semibold tabular-nums">{t("confirmed", { n: ready })}</p>

          <Button
            size="lg"
            disabled={meReady}
            onClick={() => send("match:accept")}
            className="min-h-12 w-full font-display text-base font-bold uppercase tracking-wide"
          >
            {meReady ? t("accepted") : t("accept")}
          </Button>
          <p className="text-muted-foreground text-xs">{meReady ? t("waiting") : t("anonymous")}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
