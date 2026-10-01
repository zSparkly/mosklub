"use client";

import { useEffect } from "react";

/**
 * Reveal-on-scroll driver. Elements opt in with `data-reveal` (variants: "up",
 * "left", "right", "fade") and optional `style={{ "--reveal-delay": "120ms" }}`
 * for stagger. CSS lives in globals.css; this component only flips the
 * `is-revealed` class the first time an element enters the viewport.
 *
 * A MutationObserver keeps the scan live so elements that arrive after mount —
 * streamed server components, client-side navigations, tab switches — are
 * picked up too. Without it, anything rendered after hydration would stay
 * stuck at opacity 0.
 */
export function ScrollReveal() {
  useEffect(() => {
    // Browsers without IntersectionObserver get everything revealed up front —
    // a missing observer must never leave content stuck at opacity 0.
    if (typeof IntersectionObserver === "undefined") {
      for (const element of document.querySelectorAll("[data-reveal]")) {
        element.classList.add("is-revealed");
      }
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const intersection = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          intersection.unobserve(entry.target);
        }
      },
      // Huge top margin: anything at or above the viewport counts as seen, so
      // content skipped by fast anchor jumps settles revealed instead of
      // staying invisible until the user happens to scroll back past it.
      { threshold: 0.05, rootMargin: "100000px 0px -56px 0px" },
    );

    const tracked = new WeakSet<Element>();
    function track(element: Element) {
      if (tracked.has(element) || element.classList.contains("is-revealed")) {
        return;
      }
      tracked.add(element);
      if (reduceMotion) {
        element.classList.add("is-revealed");
      } else {
        intersection.observe(element);
      }
    }

    function scan(root: ParentNode) {
      if (root instanceof Element && root.matches("[data-reveal]")) {
        track(root);
      }
      for (const element of root.querySelectorAll("[data-reveal]")) {
        track(element);
      }
    }

    scan(document);

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) scan(node);
        }
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      intersection.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}
