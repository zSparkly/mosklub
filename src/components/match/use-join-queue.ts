"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";

import { joinQueue } from "@/lib/live/socket";
import { primeMatchAudio } from "@/lib/desktop-notifications";
import { useLive } from "@/lib/live/store";
import { mmss } from "@/lib/use-now";

const ERRORS = new Set(["busy", "banned", "cooldown", "offline", "rate_limited"]);

/** Entra na fila e, no mesmo clique, pede permissão de notificação (o browser exige gesto do usuário). */
export function useJoinQueue() {
  const t = useTranslations("dashboard.focus.errors");
  const en = useLocale() === "en";
  return useCallback(() => {
    primeMatchAudio();
    if (!window.isSecureContext) toast.info("O aviso do Windows exige HTTPS. Neste endereço HTTP, acompanhe a fila pelo site e pelo som.");
    else if (typeof Notification !== "undefined" && Notification.permission === "default") void Notification.requestPermission().catch(() => {});
    else if (typeof Notification !== "undefined" && Notification.permission === "denied") toast.info("Ative as notificações nas permissões deste site no navegador para receber o aviso do Windows.");
    void joinQueue().then((e) => {
      if (e === "roles_required") {
        toast.error(en ? "You and your duo must select the new specializations in Profile before queueing." : "Você e seu duo precisam selecionar as novas especializações no Perfil antes de entrar na fila.");
        window.location.assign("/app/profile/me");
      } else if (e === "verification_required") {
        toast.error(en ? "All players must complete account verification before queueing." : "Todos os jogadores precisam concluir a verificação da conta antes de entrar na fila.");
      } else if (e === "duo_points_gap") {
        toast.error(en ? "Duo members must be within 250 platform points. Leave the duo to queue solo." : "O Duo só pode jogar com diferença de até 250 pontos na plataforma. Saia do duo para puxar solo.");
      } else if (e === "cooldown") {
        const live = useLive.getState();
        const block = live.s?.duoCooldown;
        if (block && block.until > Date.now() + live.offset) {
          const minutes = Math.ceil((block.until - Date.now() - live.offset) / 60000);
          const time = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : `${minutes}min`;
          toast.error(en ? `${block.name} cannot queue for ${time}. Wait or leave the duo to queue solo.` : `${block.name} não poderá puxar partida durante ${time}. Aguarde ou saia do duo para puxar solo.`);
          return;
        }
        const remaining = Math.max(0, (live.s?.me.cooldownUntil ?? 0) - Date.now() - live.offset);
        toast.error(remaining > 0 ? t("cooldown", {time: mmss(remaining)}) : t("duoCooldown"));
      } else if (e) toast.error(t(ERRORS.has(e) ? (e as "busy") : "offline"));
    });
  }, [t, en]);
}
