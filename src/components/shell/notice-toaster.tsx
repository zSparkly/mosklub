"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useLive } from "@/lib/live/store";
import { useRouter } from "@/i18n/navigation";
import { notifyDesktop, playSocialAudio, primeSocialAudio } from "@/lib/desktop-notifications";
import { DodgeRequeueDialog } from "./dodge-requeue-dialog";

const KEY: Record<string, "cooldownToast" | "requeuedToast"> = { cooldown: "cooldownToast", requeued: "requeuedToast" };

/** Vira toast cada aviso novo do servidor (os antigos ficam no sino). */
export function NoticeToaster() {
  const t = useTranslations("ready");
  const bell = useTranslations("dashboard.bell");
  const router = useRouter();
  const notices = useLive((d) => d.notices);
  const seen = useRef(new Set(notices.map(n => n.id)));
  useEffect(() => {
    const unlock = () => { try { primeSocialAudio(); } catch { /* Sound is optional. */ } };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);
  useEffect(() => {
    let social = false;
    for (const n of notices.filter(n => !seen.current.has(n.id))) {
      const k = KEY[n.key];
      if (k) (n.key === "cooldown" ? toast.error : toast)(t(k));
      if (n.key === "duoRequeueStopped") toast.warning(bell("duoRequeueStopped"), { duration: 15000 });
      if (n.key === "friendRequest" || n.key === "duoInvite") {
        social = true;
        toast.info(bell(n.key), {
          id: n.id, duration: 15000, closeButton: true,
          action: { label: bell("openInvites"), onClick: () => router.push(n.href ?? "/app/friends") },
          style: { border: "2px solid var(--primary)", boxShadow: "0 0 28px color-mix(in srgb, var(--primary) 25%, transparent)" },
        });
        void notifyDesktop("mosKlub", bell(n.key), n.id, n.href ?? "/app/friends");
      }
    }
    if (social) playSocialAudio();
    seen.current = new Set(notices.map(n => n.id));
  }, [notices, t, bell, router]);
  return <DodgeRequeueDialog />;
}
