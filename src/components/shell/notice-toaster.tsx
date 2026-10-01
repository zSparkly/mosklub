"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useDemo } from "@/stores/demo-store";

const KEY: Record<string, "cooldownToast" | "requeuedToast"> = { cooldown: "cooldownToast", requeued: "requeuedToast" };

/** Vira toast cada aviso novo do motor (os antigos ficam no sino). */
export function NoticeToaster() {
  const t = useTranslations("ready");
  const notices = useDemo((d) => d.s.notices);
  const seen = useRef(notices.length);
  useEffect(() => {
    for (const n of notices.slice(seen.current)) {
      const k = KEY[n.key];
      if (k) (n.key === "cooldown" ? toast.error : toast)(t(k));
    }
    seen.current = notices.length;
  }, [notices, t]);
  return null;
}
