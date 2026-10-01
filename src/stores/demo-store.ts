"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as E from "@/lib/sim/engine";

export const DEMO_SEED = 42;

type Act = (s: E.DemoState, now: number) => E.DemoState;

interface DemoStore {
  s: E.DemoState;
  act: (f: Act) => void;
  reset: () => void;
}

export const useDemo = create<DemoStore>()(
  persist(
    (set) => ({
      s: E.createInitialState(DEMO_SEED, Date.now()),
      act: (f) =>
        set((st) => {
          const next = f(st.s, Date.now());
          return next === st.s ? st : { s: next };
        }),
      reset: () => set({ s: E.createInitialState(DEMO_SEED, Date.now()) }),
    }),
    { name: "mosklub-demo", version: 1, partialize: (st) => ({ s: st.s }) },
  ),
);

// Só em dev: deixa a store e o motor acessíveis no console pra testar o fluxo sem depender de animação.
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  Object.assign(window, { __demo: useDemo, __engine: E });
}
