"use client";

import { useEffect, useState } from "react";

/**
 * Returns false during SSR and the first client render, then true after the
 * component has mounted in the browser. Use it to defer any output that depends
 * on the browser's timezone (toLocale / Intl) or on the current instant
 * (Date.now / new Date) so the server HTML and the first client render match,
 * avoiding React hydration mismatches (#418/#419).
 */
export function useIsMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
