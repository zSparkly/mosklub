"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight, Check, ChevronRight, ShieldCheck, User, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { MAPS, RANKS, rankImg } from "@/lib/game-data";
import { mmScore, rankWeight } from "@/lib/game/matchmaking";

const HOW_STEP_EVENT = "mosklub:how-step";

export type HowStep = [string, string, string];

export function HowItWorksTour({ steps, trackingPreview }: { steps: HowStep[]; trackingPreview: ReactNode }) {
  const t = useTranslations("landing.how");
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const activeStep = steps[activeIndex] ?? steps[0];

  useEffect(() => {
    const onStep = (event: Event) => {
      const next = (event as CustomEvent<number>).detail;
      if (Number.isInteger(next) && next >= 0 && next < steps.length) setActiveIndex(next);
    };
    window.addEventListener(HOW_STEP_EVENT, onStep);
    return () => window.removeEventListener(HOW_STEP_EVENT, onStep);
  }, [steps.length]);

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };
  const counter = `${String(activeIndex + 1).padStart(2, "0")} / ${String(steps.length).padStart(2, "0")}`;

  return (
    <div className="mk-how-flow" data-active-step={activeIndex}>
      <div className="mk-how-chapters">
        <div className="mk-how-chapters-head">
          <span>{t("storyLabel")}</span>
          <strong>{counter}</strong>
        </div>
        <div className="mk-how-chapter-track" aria-hidden>
          <i />
          {steps.map(([number], index) => (
            <span key={number} data-active={index <= activeIndex} />
          ))}
        </div>
        <div className="mk-how-chapter-list" role="group" aria-label={t("storyLabel")}>
          {steps.map(([number, title, description], index) => {
            const active = index === activeIndex;
            return (
              <button key={number} type="button" className="mk-how-chapter" aria-pressed={active} onClick={() => setActiveIndex(index)}>
                <span className="mk-how-chapter-index">
                  {active ? <motion.span layoutId="mk-how-active-step" className="mk-how-chapter-active" transition={transition} /> : null}
                  {number}
                </span>
                <span className="mk-how-chapter-copy">
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                <ArrowRight aria-hidden />
              </button>
            );
          })}
        </div>
        <span className="mk-how-chapter-cue" aria-hidden>
          {t("storyCue")}
          <ArrowDown />
        </span>
      </div>

      <div className="mk-how-preview-stage">
        <div className="mk-how-preview-head">
          <span>{t("interfaceLabel")}</span>
          <strong aria-live="polite">{activeStep[1]}</strong>
          <span>{counter}</span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeIndex}
            className="mk-how-flow-screen"
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -10 }}
            transition={transition}
          >
            {activeIndex === 0 ? <RankPreview /> : activeIndex === 1 ? <ReadyVetoPreview /> : (
              <div className="mk-tour-tracking mk-tour-tracking-reuse">{trackingPreview}</div>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mk-how-preview-caption">
          <span>{activeStep[0]}</span>
          <p>{activeStep[2]}</p>
        </div>
      </div>
    </div>
  );
}

function RankPreview() {
  const t = useTranslations("landing.how.rank");
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(5);
  const rank = RANKS[index];
  const score = Math.round(mmScore({ rankScore: rank.score, points: 1000, matchesPlayed: 0 }));
  const w = rankWeight(0);
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="mk-tour-configure">
      <span className="mk-tour-field-label">{t("field")}</span>
      <div className="mk-tour-rank-route">
        <button type="button" className="mk-tour-rank-field" data-active="true" aria-pressed>
          <span>{t("current")}</span>
          <motion.span key={rank.slug} layout transition={transition}>
            <Image src={rankImg(rank.slug)} alt="" width={104} height={104} />
          </motion.span>
          <strong className="max-w-full truncate" style={{ fontSize: "clamp(0.9rem, 3.4vw, 1.6rem)", fontVariationSettings: "'wdth' 72" }}>{rank.label}</strong>
        </button>
        <div className="mk-tour-rank-line" aria-hidden>
          <span />
          <motion.i initial={false} animate={{ scaleX: index / (RANKS.length - 1) + 0.3 }} transition={transition} />
          <ArrowRight />
        </div>
        <button type="button" tabIndex={-1} className="mk-tour-rank-field" data-active="false" aria-pressed={false}>
          <span>{t("target")}</span>
          <motion.span key={score} layout transition={transition} className="grid size-[104px] place-items-center">
            <span className="font-display text-4xl font-bold tnum text-foreground">{score}</span>
          </motion.span>
          <strong className="font-sans text-muted-foreground" style={{ fontSize: "clamp(0.75rem, 2.4vw, 0.95rem)", fontWeight: 600 }}>
            {t("calibration", { rank: Math.round(w * 100), points: Math.round((1 - w) * 100) })}
          </strong>
        </button>
      </div>
      <div className="mk-tour-rank-selector" role="group" aria-label={t("current")}>
        {RANKS.map((r, i) => (
          <button
            key={r.slug}
            type="button"
            data-motion="rank-node"
            data-state={i === index ? "current" : i < index ? "route" : "idle"}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <Image src={rankImg(r.slug)} alt="" width={34} height={34} />
            <span>{r.label}</span>
          </button>
        ))}
      </div>
      <Link href="/sign-up" className="mk-tour-primary-action">
        {t("continue")}
        <ArrowRight />
      </Link>
    </div>
  );
}

function ReadyVetoPreview() {
  const t = useTranslations("landing.how.ready");
  const [maps] = useState(() => [MAPS[3], MAPS[8], MAPS[0]]);
  const [ready, setReady] = useState(4);
  useEffect(() => {
    const id = setInterval(() => setReady((v) => (v >= 12 ? 4 : v + 1)), 380);
    return () => clearInterval(id);
  }, []);
  const sequence = t.raw("sequence") as [string, string][];
  const picked = maps[2];

  return (
    <div className="mk-tour-detail-grid mk-tour-checkout" aria-hidden>
      <div className="mk-tour-checkout-showcase">
        <div className="mk-tour-detail-head">
          <span>{t("head")}</span>
          <strong>
            <ShieldCheck />
            {t("anonymous")}
          </strong>
        </div>
        <div className="mk-tour-payment-console">
          <div className="mk-tour-payment-console-head">
            <div>
              <span>{t("confirmed")}</span>
              <strong className="tnum">{ready}/12</strong>
            </div>
            <span className="tnum text-sm text-muted-foreground">
              {t("timer")} 00:{String(Math.max(0, 60 - ready * 4)).padStart(2, "0")}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5 py-3">
            {Array.from({ length: 12 }, (_, i) => (
              <span
                key={i}
                className={`grid aspect-square place-items-center rounded-md border transition-colors duration-300 ${
                  i < ready ? "border-primary/70 bg-primary/20 text-brand-300" : "border-line bg-white/4 text-ink-faint"
                }`}
              >
                {i < ready ? <Check className="size-4" /> : <User className="size-4" />}
              </span>
            ))}
          </div>
          <div className="mk-tour-payment-methods">
            {maps.map((m, i) => (
              <div key={m.slug} data-active={i === 2 ? "true" : undefined} className={i < 2 ? "opacity-50" : undefined}>
                <Image src={m.image!} alt="" width={56} height={32} className="h-8 w-14 rounded object-cover" />
                <strong className={i < 2 ? "line-through" : undefined}>{m.name.split(": ").pop()}</strong>
                {i < 2 ? <X /> : <Check />}
              </div>
            ))}
          </div>
          <dl className="mk-tour-checkout-summary">
            <div>
              <dt>{t("summaryMatch")}</dt>
              <dd>{t("summaryMatchValue", { mode: picked.mode })}</dd>
            </div>
            <div>
              <dt>{t("summaryMap")}</dt>
              <dd>{picked.name}</dd>
            </div>
            <div data-total>
              <dt>{t("summaryRule")}</dt>
              <dd>{t("summaryRuleValue")}</dd>
            </div>
          </dl>
          <div className="mk-tour-checkout-action">
            <strong>{t("action")}</strong>
            <ChevronRight />
          </div>
          <p className="mk-tour-checkout-security">
            <ShieldCheck />
            {t("security")}
          </p>
        </div>
      </div>
      <aside className="mk-tour-detail-context">
        <h3>{t("asideTitle")}</h3>
        <p>{t("asideText")}</p>
        <ol>
          {sequence.map(([title, description], index) => (
            <li key={title}>
              <b>{index + 1}</b>
              <span>
                <strong>{title}</strong>
                {description}
              </span>
            </li>
          ))}
        </ol>
        <div className="mk-tour-outcome">
          <span>{t("outcome")}</span>
          <strong>{t("outcomeValue")}</strong>
        </div>
      </aside>
    </div>
  );
}
