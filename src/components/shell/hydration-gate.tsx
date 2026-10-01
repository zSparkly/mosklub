"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useDemo } from "@/stores/demo-store";

/** Só renderiza depois que a store voltou do localStorage, pra o SSR não brigar com o estado salvo. */
export function HydrationGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (useDemo.persist.hasHydrated()) setReady(true);
    return useDemo.persist.onFinishHydration(() => setReady(true));
  }, []);
  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner className="size-6 text-primary" />
      </div>
    );
  }
  return <>{children}</>;
}
