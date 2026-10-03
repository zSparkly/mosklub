"use client";

import { useEffect } from "react";

/** Alterna o título da aba enquanto `active` for true. */
export function useTitleFlash(active: boolean, text: string) {
  useEffect(() => {
    if (!active) return;
    const original = document.title;
    let on = false;
    const id = setInterval(() => {
      on = !on;
      document.title = on ? text : original;
    }, 800);
    return () => {
      clearInterval(id);
      document.title = original;
    };
  }, [active, text]);
}
