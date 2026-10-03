"use client";

import { useEffect } from "react";

/** Marca o <html> com data-scrolled/data-scrolling; o CSS do header reage a isso. */
export function HeaderScrollState() {
  useEffect(() => {
    const root = document.documentElement;
    let settleTimer = 0;
    const syncPosition = () => {
      const next = window.scrollY > 20;
      if ((root.dataset.scrolled === "true") === next) return;
      root.dataset.scrolled = next ? "true" : "false";
    };
    const syncScrollState = () => {
      syncPosition();
      root.dataset.scrolling = "true";
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => delete root.dataset.scrolling, 180);
    };
    syncPosition();
    window.addEventListener("scroll", syncScrollState, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncScrollState);
      window.clearTimeout(settleTimer);
      delete root.dataset.scrolled;
      delete root.dataset.scrolling;
    };
  }, []);
  return null;
}
