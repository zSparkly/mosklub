"use client";

import { useEffect, useState } from "react";

import { useLive } from "@/lib/live/store";

/** Relógio de tela pra contagens regressivas. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

/** Relógio alinhado ao do servidor (o game manda `now` em todo estado). */
export function useServerNow(intervalMs = 1000) {
  return useNow(intervalMs) + useLive((d) => d.offset);
}
