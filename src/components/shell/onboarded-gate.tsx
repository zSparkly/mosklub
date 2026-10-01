"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { useDemo } from "@/stores/demo-store";

/** Quem ainda não vinculou o ID vai pro onboarding. */
export function OnboardedGate({ children }: { children: ReactNode }) {
  const user = useDemo((d) => d.s.user);
  const router = useRouter();
  useEffect(() => {
    if (!user) router.replace("/app/onboarding");
  }, [user, router]);
  return user ? <>{children}</> : null;
}
