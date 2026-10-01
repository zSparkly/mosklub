"use client";

import type { ReactNode } from "react";
import { useIsMounted } from "@/lib/use-is-mounted";

/**
 * Renders `children` only after the component has mounted on the client; until
 * then it renders `fallback` (a neutral, timezone-independent placeholder).
 * Wrap anything whose output depends on the browser timezone or the current
 * time so SSR and the first client render agree — preventing hydration
 * mismatches without turning the whole page into a client component.
 */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return useIsMounted() ? <>{children}</> : <>{fallback}</>;
}
