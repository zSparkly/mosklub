"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { useLive } from "@/lib/live/store";
import { dodgeRequest } from "@/lib/live/socket";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
export function DodgeRequeueDialog() {
  const ticket = useLive(s => s.s?.dodgeRequeue);
  const en = useLocale() === "en";
  const [busy, setBusy] = useState(false);
  return <AlertDialog open={!!ticket}><AlertDialogContent><AlertDialogHeader>
    <AlertDialogTitle>{en ? "Match cancelled" : "Partida cancelada"}</AlertDialogTitle>
    <AlertDialogDescription>{en ? `${ticket?.name} dodged. You received no penalty. Confirm to queue again with priority.` : `${ticket?.name} deu Dodge. Você não recebeu punição. Confirme para voltar à fila com prioridade.`}{ticket?.confirmed && (en ? " Waiting for your duo to confirm." : " Aguardando a confirmação do seu duo.")}</AlertDialogDescription>
    </AlertDialogHeader><AlertDialogFooter><Button disabled={busy} onClick={async () => {
      if (!ticket) return; setBusy(true);
      const error = await dodgeRequest("match:dodge-requeue", ticket.matchId); setBusy(false);
      if (error && error !== "waiting_duo") toast.error(en ? "Could not requeue. Try again." : "Não foi possível voltar à fila. Tente novamente.");
    }}>{busy ? "…" : en ? "Confirm and requeue" : "Confirmar e voltar à fila"}</Button></AlertDialogFooter>
  </AlertDialogContent></AlertDialog>;
}
