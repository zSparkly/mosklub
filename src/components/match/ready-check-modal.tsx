"use client";

import { Check, User } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePathname, useRouter } from "@/i18n/navigation";
import { acceptReady, currentMatch, READY_MS, USER_ID } from "@/lib/sim/engine";
import { mmss, useNow } from "@/lib/use-now";
import { useTitleFlash } from "@/lib/use-title-flash";
import { cn } from "@/lib/utils";
import { useDemo } from "@/stores/demo-store";

const R = 54;
const C = 2 * Math.PI * R;

export function ReadyCheckModal() {
  const t = useTranslations("ready");
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const s = useDemo((d) => d.s);
  const act = useDemo((d) => d.act);
  const now = useNow(250);
  const m = currentMatch(s);
  const open = m?.status === "READY_CHECK";
  const played = useRef<string | null>(null);
  const status = m?.status;

  useTitleFlash(open, t("flash"));

  useEffect(() => {
    if (!open || !m || played.current === m.id) return;
    played.current = m.id;
    const audio = new Audio("/sounds/match-found.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {});
  }, [open, m]);

  useEffect(() => {
    if (status === "MAP_VETO" && pathname !== "/app/match") router.push("/app/match");
  }, [status, pathname, router]);

  if (!m || !open) return null;

  const left = Math.max(0, m.readyDeadline - now);
  const progress = left / READY_MS;
  const ready = m.readyIds.length;
  const meReady = m.readyIds.includes(USER_ID);

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        className="border-primary/40 bg-surface-2 overflow-hidden rounded-panel p-0 shadow-[0_0_80px_-20px_rgba(224,0,0,0.6)] sm:max-w-md"
      >
        <div className="relative flex flex-col items-center gap-5 px-6 pt-7 pb-6 text-center">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgba(224,0,0,0.35),transparent_70%)]" aria-hidden />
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
                    lit ? "border-primary/70 bg-primary/20 text-brand-300 shadow-glow" : "border-line bg-white/4 text-ink-faint",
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
            onClick={() => act(acceptReady)}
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
