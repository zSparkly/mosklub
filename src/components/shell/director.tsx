"use client";

import { useEffect } from "react";
import { tick } from "@/lib/sim/engine";
import { useDemo } from "@/stores/demo-store";

/** Relógio da demo: chama o motor a cada 500 ms. Toda a regra mora no `tick`. */
export function Director() {
  const act = useDemo((d) => d.act);
  useEffect(() => {
    const id = setInterval(() => act(tick), 500);
    return () => clearInterval(id);
  }, [act]);
  return null;
}
