"use client";

import { useUser } from "@clerk/nextjs";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { RankBadge } from "@/components/match/rank-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { rankLabel } from "@/lib/game-data";
import { onboard } from "@/lib/sim/engine";
import { isValidMrId, type Lookup } from "@/lib/sim/lookup";
import type { PlayerRole } from "@/lib/sim/types";
import { cn } from "@/lib/utils";
import { useDemo } from "@/stores/demo-store";

const ROLES: PlayerRole[] = ["TANK", "DPS", "SUP", "FLEX"];
const slide = { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22 } };

export function OnboardingForm() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const act = useDemo((d) => d.act);
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const [mrId, setMrId] = useState("");
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [found, setFound] = useState<Lookup | null>(null);
  const [nickname, setNickname] = useState("");
  const [role, setRole] = useState<PlayerRole>("FLEX");

  const invalid = touched && !isValidMrId(mrId);

  async function link() {
    setTouched(true);
    if (!isValidMrId(mrId)) return;
    setLoading(true);
    setFailed(false);
    try {
      const [res] = await Promise.all([fetch(`/api/lookup?id=${encodeURIComponent(mrId.trim())}`), new Promise((r) => setTimeout(r, 900))]);
      if (!res.ok) throw new Error(String(res.status));
      setFound(await res.json());
      setNickname(user?.username ?? user?.firstName ?? "");
      setStep(2);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  function finish() {
    if (!found) return;
    act((s, now) =>
      onboard(s, now, { name: found.officialName, mrId: mrId.trim(), role, rank: found.rank, rankScore: found.rankScore, nickname: nickname.trim() || undefined }),
    );
    router.push("/app");
  }

  return (
    <div className="hud-frame w-full max-w-md border border-border bg-card/95 p-6 shadow-card backdrop-blur md:p-8">
      <p className="eyebrow">{t("step", { n: step })}</p>
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.form key="s1" {...slide} className="mt-3 flex flex-col gap-4" onSubmit={(e) => (e.preventDefault(), void link())}>
            <div>
              <h1 className="text-2xl font-bold">{t("idTitle")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{t("idHelp")}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mrid">{t("idLabel")}</Label>
              <Input
                id="mrid"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t("idPlaceholder")}
                value={mrId}
                onChange={(e) => setMrId(e.target.value.replace(/\D/g, "").slice(0, 12))}
                onBlur={() => setTouched(true)}
                aria-invalid={invalid}
                aria-describedby="mrid-error"
                className="tnum h-11 text-lg"
              />
              <p id="mrid-error" className="min-h-5 text-sm text-destructive">
                {invalid ? t("idInvalid") : failed ? t("error") : ""}
              </p>
            </div>
            <Button type="submit" disabled={loading} className="hud-frame-sm h-11 rounded-none font-display text-base italic">
              {loading ? (
                <>
                  <Spinner /> {t("searching")}
                </>
              ) : (
                t("link")
              )}
            </Button>
          </motion.form>
        )}

        {step === 2 && found && (
          <motion.div key="s2" {...slide} className="mt-3 flex flex-col gap-5">
            <h1 className="text-2xl font-bold">{t("found")}</h1>
            <div className="hud-frame flex items-center gap-4 border border-primary/50 bg-accent/40 p-4 shadow-glow">
              <RankBadge rank={found.rank} size={56} />
              <div>
                <p className="text-xs text-muted-foreground">{t("officialName")}</p>
                <p className="font-display text-xl font-bold italic">{found.officialName}</p>
                <p className="text-sm text-muted-foreground">
                  {t("rank")}: <span className="text-foreground">{rankLabel(found.rank)}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button variant="ghost" className="sm:flex-1" onClick={() => (setStep(1), setFound(null))}>
                {t("notYou")}
              </Button>
              <Button className="hud-frame-sm rounded-none sm:flex-1" onClick={() => setStep(3)}>
                {t("confirm")}
              </Button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" {...slide} className="mt-3 flex flex-col gap-5">
            <h1 className="text-2xl font-bold">{t("profileTitle")}</h1>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nick">{t("nickname")}</Label>
              <Input id="nick" maxLength={24} value={nickname} onChange={(e) => setNickname(e.target.value)} className="h-11" />
              <p className="text-xs text-muted-foreground">{t("nicknameHelp")}</p>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">{t("role")}</legend>
              <div className="grid grid-cols-4 gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={role === r}
                    onClick={() => setRole(r)}
                    className={cn(
                      "hud-frame-sm border px-2 py-2.5 text-sm font-semibold transition-colors",
                      role === r ? "border-primary bg-primary text-primary-foreground" : "border-border bg-muted hover:border-primary/60",
                    )}
                  >
                    {t(`roles.${r}`)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t("roleHelp")}</p>
            </fieldset>
            <Button onClick={finish} className="hud-frame h-12 rounded-none font-display text-lg italic">
              {t("finish")}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
