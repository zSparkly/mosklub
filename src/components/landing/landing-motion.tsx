"use client";

import { animate } from "animejs";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function LandingMotion() {
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const supportsDesktopScroll = window.matchMedia(
      "(min-width: 768px) and (pointer: fine)",
    ).matches;

    if (reduceMotion || !supportsDesktopScroll) return;

    let disposed = false;
    let lenis: import("lenis").default | null = null;
    let tick: ((time: number) => void) | null = null;
    void import("lenis").then(({ default: Lenis }) => {
      if (disposed) return;
      lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, syncTouch: false });
      tick = (time: number) => lenis?.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    });

    const handleAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (
        event.target as Element | null
      )?.closest<HTMLAnchorElement>('a[href^="#"]');
      const href = anchor?.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.getElementById(decodeURIComponent(href.slice(1)));
      if (!target || !lenis) return;

      event.preventDefault();
      lenis.scrollTo(target, { offset: -96, duration: 0.9 });
    };

    document.addEventListener("click", handleAnchorClick, true);

    return () => {
      disposed = true;
      document.removeEventListener("click", handleAnchorClick, true);
      if (tick) gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis?.off("scroll", ScrollTrigger.update);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  useGSAP(() => {
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const landing = document.querySelector<HTMLElement>(".mk-landing");
      const ambient = document.querySelectorAll<HTMLElement>(".mk-ambient");
      if (landing && ambient.length) {
        const drift = [
          { el: ambient[0], to: "74%" }, // primary: 8% -> 82%
          { el: ambient[1], to: "34%" }, // secondary: 38% -> 72%
        ];
        for (const { el, to } of drift) {
          if (!el) continue;
          gsap.to(el, {
            transform: `translateY(${to})`,
            ease: "none",
            scrollTrigger: {
              trigger: landing,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.6,
            },
          });
        }
      }

      const intro = gsap.timeline({
        defaults: { ease: "power3.out", duration: 0.56 },
      });

      intro
        .from('[data-motion="hero-eyebrow"]', { y: 12, opacity: 0 })
        .fromTo(
          ".mk-hero-title-line",
          { clipPath: "inset(0 0 100% 0)", y: 12 },
          { clipPath: "inset(0 0 0% 0)", y: 0, duration: 0.72, stagger: 0.12 },
          "-=0.2",
        )
        .from('[data-motion="hero-subtitle"]', { y: 14, opacity: 0 }, "-=0.36")
        .from(
          '[data-motion="hero-ctas"] > *',
          { y: 12, opacity: 0, duration: 0.44, stagger: 0.07 },
          "-=0.32",
        )
        .fromTo(
          '[data-motion="hero-stage"]',
          { opacity: 0, y: 22, scale: 0.975 },
          { opacity: 1, y: 0, scale: 1, duration: 0.82, ease: "power2.out" },
          "-=0.44",
        )
        .from(
          ".mk-rank-room-services button",
          { opacity: 0, x: -10, stagger: 0.06, duration: 0.4 },
          "-=0.42",
        )
        .fromTo(
          ".mk-rank-room-banner-art",
          { scale: 1.14 },
          { scale: 1.02, duration: 1.1, ease: "power2.out" },
          "<",
        )
        .from(
          ".mk-rank-room-capabilities li",
          { opacity: 0, y: 8, stagger: 0.08, duration: 0.36 },
          "-=0.62",
        )
        .from(
          ".mk-rank-room-open",
          { opacity: 0, y: 8, duration: 0.36 },
          "-=0.28",
        );

      const roomGames = gsap.utils.toArray<HTMLElement>(
        '[data-motion="rank-room-game"]',
      );
      if (roomGames.length > 0) {
        roomGames.forEach((game, index) => {
          animate(game, {
            opacity: { from: 0 },
            scale: { from: 0.88 },
            delay: 420 + index * 55,
            duration: 420,
            ease: "outExpo",
          });
        });
      }

      const rankNodes = gsap.utils.toArray<HTMLElement>(
        '[data-motion="rank-node"]',
      );
      if (rankNodes.length > 0) {
        ScrollTrigger.create({
          trigger: ".mk-tour-rank-selector",
          start: "top 82%",
          once: true,
          onEnter: () => {
            rankNodes.forEach((node, index) => {
              animate(node, {
                opacity: { from: 0 },
                translateY: { from: 10 },
                delay: index * 45,
                duration: 420,
                ease: "outExpo",
              });
            });
          },
        });
      }

      const chatMessages = gsap.utils.toArray<HTMLElement>(
        '[data-motion="room-chat"] [data-motion="chat-message"]',
      );
      const readReceipts = gsap.utils.toArray<SVGElement>(
        '[data-motion="room-chat"] [data-motion="chat-read-receipt"]',
      );

      if (chatMessages.length > 0) {
        gsap.set(chatMessages, { opacity: 0, y: 8 });
        gsap.set(readReceipts, { opacity: 0, scale: 0.82 });

        ScrollTrigger.create({
          trigger: '[data-motion="room-chat"]',
          start: "top 78%",
          once: true,
          onEnter: () => {
            gsap
              .timeline({ defaults: { ease: "power2.out" } })
              .to(chatMessages, {
                opacity: 1,
                y: 0,
                duration: 0.34,
                stagger: 0.16,
              })
              .to(
                readReceipts,
                { opacity: 1, scale: 1, duration: 0.2 },
                "-=0.12",
              );
          },
        });
      }
      const proofLine = document.querySelector<HTMLElement>(
        '[data-motion="final-proofs-line"]',
      );
      const proofPlates = gsap.utils.toArray<HTMLElement>(".mk-final-proof");
      if (proofLine && proofPlates.length > 0) {
        gsap.set(proofLine, { scaleX: 0 });
        gsap.set(proofPlates, { opacity: 0, y: 16 });
        ScrollTrigger.create({
          trigger: '[data-motion="final-proofs"]',
          start: "top 84%",
          once: true,
          onEnter: () => {
            gsap
              .timeline({ defaults: { ease: "power2.out" } })
              .to(proofLine, { scaleX: 1, duration: 0.7 })
              .to(
                proofPlates,
                { opacity: 1, y: 0, duration: 0.45, stagger: 0.1 },
                "-=0.42",
              );
          },
        });
      }
      const ladderSteps = gsap.utils.toArray<HTMLElement>(
        '[data-motion="ladder-step"][data-done="true"]',
      );
      if (ladderSteps.length > 0) {
        gsap.set(ladderSteps, { scaleX: 0 });
        ScrollTrigger.create({
          trigger: ".mk-lobby-panel-steps",
          start: "top 86%",
          once: true,
          onEnter: () => {
            gsap.to(ladderSteps, {
              scaleX: 1,
              duration: 0.45,
              stagger: 0.09,
              ease: "power2.out",
            });
          },
        });
      }
    });

    const attachStoryProgress = (
      selector: string,
      steps: number,
      progressProperty: string,
      eventName: string,
    ) => {
      const story = document.querySelector<HTMLElement>(selector);
      if (!story) return;

      let activeIndex = -1;
      story.classList.add("is-scroll-story");
      const trigger = ScrollTrigger.create({
        trigger: story,
        start: "top top+=96",
        end: "bottom bottom-=32",
        scrub: true,
        onUpdate: ({ progress }) => {
          const trackProgress = Math.min(1, (progress * steps) / (steps - 1));
          story.style.setProperty(progressProperty, String(trackProgress));

          const nextIndex = Math.min(steps - 1, Math.floor(progress * steps));
          if (nextIndex === activeIndex) return;
          activeIndex = nextIndex;
          window.dispatchEvent(
            new CustomEvent(eventName, { detail: nextIndex }),
          );
        },
      });

      return () => {
        trigger.kill();
        story.classList.remove("is-scroll-story");
        story.style.removeProperty(progressProperty);
      };
    };

    media.add(
      "(min-width: 1181px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () =>
        attachStoryProgress(
          '[data-motion="how-story"]',
          3,
          "--mk-how-progress",
          "mosklub:how-step",
        ),
    );

    return () => media.revert();
  });

  return null;
}
