"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, CheckCircle2, Hash, Map as MapIcon, Search, Swords } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState, type CSSProperties } from "react";

import { Link } from "@/i18n/navigation";
import { MAPS } from "@/lib/game-data";

const ROOM_MAPS = ["krakoa", "shin-shibuya", "royal-palace", "hells-heaven", "symbiotic-surface"]
  .map((slug) => MAPS.find((m) => m.slug === slug)!)
  .filter(Boolean);

const PHASES = [
  { key: "queue", Icon: Search },
  { key: "ready", Icon: CheckCircle2 },
  { key: "veto", Icon: MapIcon },
  { key: "match", Icon: Swords },
] as const;

type PhaseKey = (typeof PHASES)[number]["key"];

const CYCLE_MS = 3600;

function useTicker(active: boolean, max: number, stepMs: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    setN(0);
    const id = setInterval(() => setN((v) => Math.min(max, v + 1)), stepMs);
    return () => clearInterval(id);
  }, [active, max, stepMs]);
  return n;
}

export function MatchRoomMock() {
  const t = useTranslations("landing.room");
  const reduceMotion = useReducedMotion();
  const [mapSlug, setMapSlug] = useState(ROOM_MAPS[0].slug);
  const [phase, setPhase] = useState<PhaseKey>("queue");
  const [pinned, setPinned] = useState(false);
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);

  const map = ROOM_MAPS.find((m) => m.slug === mapSlug) ?? ROOM_MAPS[0];
  const headerMap = ROOM_MAPS.find((m) => m.slug === previewSlug) ?? map;
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const };

  useEffect(() => {
    if (pinned || reduceMotion) return;
    const id = setTimeout(() => {
      const i = PHASES.findIndex((p) => p.key === phase);
      const next = PHASES[(i + 1) % PHASES.length].key;
      if (next === "queue") setMapSlug(ROOM_MAPS[(ROOM_MAPS.findIndex((m) => m.slug === mapSlug) + 1) % ROOM_MAPS.length].slug);
      setPhase(next);
    }, CYCLE_MS);
    return () => clearTimeout(id);
  }, [phase, pinned, reduceMotion, mapSlug]);

  const queueSeconds = useTicker(phase === "queue", 59, 1000);
  const readyCount = useTicker(phase === "ready", 12, 240);

  const value: Record<PhaseKey, string> = {
    queue: `00:${String(8 + queueSeconds).padStart(2, "0")}`,
    ready: `${Math.max(1, readyCount)}/12`,
    veto: "2/2",
    match: "+18",
  };

  return (
    <section className="mk-rank-room" aria-label={t("label")} style={{ "--room-accent": "#e00000" } as CSSProperties}>
      <div className="mk-rank-room-topbar">
        <span>
          <Hash aria-hidden />
          {t("label")}
        </span>
        <span>{t("preview")}</span>
      </div>

      <div className="mk-rank-room-layout">
        <div className="mk-rank-room-games" role="group" aria-label={t("maps")}>
          {ROOM_MAPS.map((item) => {
            const active = item.slug === map.slug;
            return (
              <button
                key={item.slug}
                type="button"
                data-motion="rank-room-game"
                className="mk-rank-room-game"
                aria-label={item.name}
                aria-pressed={active}
                onPointerEnter={() => setPreviewSlug(item.slug)}
                onPointerLeave={() => setPreviewSlug(null)}
                onFocus={() => setPreviewSlug(item.slug)}
                onBlur={() => setPreviewSlug(null)}
                onClick={() => (setMapSlug(item.slug), setPinned(true))}
              >
                <span className="mk-rank-room-game-flyout" aria-hidden>
                  <span>{item.name}</span>
                </span>
                {active ? (
                  <motion.span layoutId="mk-rank-room-game-active" className="mk-rank-room-game-active" transition={transition} />
                ) : null}
                <span className="mk-rank-room-game-thumb">
                  <Image src={item.image!} alt="" fill sizes="48px" className="mk-rank-room-game-art" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mk-rank-room-services">
          <div className="mk-rank-room-services-head" data-preview={previewSlug ? "true" : undefined}>
            <Image src="/brand/moska-logo.jpg" alt="" aria-hidden width={18} height={18} className="mk-logo-moska mk-rank-room-head-logo rounded" />
            <Image src="/brand/moskete-logo.png" alt="" aria-hidden width={18} height={18} className="mk-logo-moskete mk-rank-room-head-logo rounded" />
            <span>{headerMap.name}</span>
          </div>
          <div role="group" aria-label={t("phases")}>
            {PHASES.map(({ key, Icon }) => {
              const active = key === phase;
              return (
                <button key={key} type="button" aria-pressed={active} onClick={() => (setPhase(key), setPinned(true))}>
                  {active ? <motion.span layoutId="mk-rank-room-service-active" transition={transition} /> : null}
                  <Icon className="mk-rank-room-service-mark" aria-hidden />
                  <strong>{t(`phase.${key}.name`)}</strong>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mk-rank-room-main">
          <div className="mk-rank-room-channel">
            <span>
              <Hash aria-hidden />
              {t(`phase.${phase}.channel`)}
            </span>
            <span data-state="ready">{t("live")}</span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${map.slug}-${phase}`}
              className="mk-rank-room-content"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
              transition={transition}
            >
              <div className="mk-rank-room-banner">
                <Image src={map.image!} alt="" fill priority sizes="(min-width: 1120px) 42vw, 100vw" className="mk-rank-room-banner-art" />
                <span className="mk-rank-room-banner-shade" />
                <div>
                  <span>{t("selected")}</span>
                  <strong>{map.name}</strong>
                  <p>{t(`phase.${phase}.name`)}</p>
                  <small>{t("summary", { mode: map.mode })}</small>
                </div>
              </div>

              <div className="mk-rank-room-feed">
                <div className="mk-rank-room-status" data-state="ready" role="status" aria-live="polite">
                  <span aria-hidden />
                  <strong>{t("live")}</strong>
                  <span>{t(`phase.${phase}.name`)}</span>
                </div>

                <div className="mk-rank-room-quote">
                  <div className="mk-rank-room-price">
                    <span>{t(`phase.${phase}.label`)}</span>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.strong
                        key={value[phase]}
                        className="tnum"
                        initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                        transition={transition}
                      >
                        {value[phase]}
                      </motion.strong>
                    </AnimatePresence>
                    <small>{t(`phase.${phase}.note`, { range: 50 + queueSeconds * 10 })}</small>
                  </div>
                  <div className="mk-rank-room-price-actions">
                    <span>{map.mode}</span>
                  </div>
                </div>

                <Link href="/sign-up" className="mk-rank-room-open">
                  {t("open")}
                  <ArrowUpRight aria-hidden />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
