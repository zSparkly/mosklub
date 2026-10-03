"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";

import { joinQueue } from "@/lib/live/socket";

const ERRORS = new Set(["busy", "banned", "cooldown", "offline"]);

/** Entra na fila e, no mesmo clique, pede permissão de notificação (o browser exige gesto do usuário). */
export function useJoinQueue() {
  const t = useTranslations("dashboard.focus.errors");
  return useCallback(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission();
    void joinQueue().then((e) => {
      if (e) toast.error(t(ERRORS.has(e) ? (e as "busy") : "offline"));
    });
  }, [t]);
}
