"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useServerNow } from "@/lib/use-now";
import { toast } from "sonner";
import { useLive } from "@/lib/live/store";
import { dodgeRequest } from "@/lib/live/socket";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
export function DodgeRequeueDialog() {
  const ticket = useLive(s => s.s?.dodgeRequeue);
  const en = useLocale() === "en";
  const router = useRouter();
  const now = useServerNow(1000);
  const block = useLive(s => s.s?.duoCooldown);
  const minutes = Math.max(0, Math.ceil(((block?.until ?? now) - now) / 60000));
  const time = minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}min` : `${minutes}min`;
  const [busy, setBusy] = useState(false);
  return <AlertDialog open={!!ticket}><AlertDialogContent><AlertDialogHeader>
    <AlertDialogTitle>{en ? "Match cancelled" : "Partida cancelada"}</AlertDialogTitle>
    <AlertDialogDescription>{ticket?.kicked ? (en ? `${ticket.name} dodged. You received no penalty and remain in your duo. ${block?.name ?? ticket.name} cannot queue for ${time}. Wait or leave the duo to play solo.` : `${ticket.name} deu Dodge. Você não recebeu punição e continua em duo. ${block?.name ?? ticket.name} não poderá puxar partida por ${time}. Aguarde ou saia do duo para puxar solo.`) : en ? `${ticket?.name} dodged. You received no penalty. Confirm to queue again with priority.` : `${ticket?.name} deu Dodge. Você não recebeu punição. Confirme para voltar à fila com prioridade.`}{ticket?.confirmed && (en ? " Waiting for your duo to confirm." : " Aguardando a confirmação do seu duo.")}</AlertDialogDescription>
    </AlertDialogHeader><AlertDialogFooter><Button disabled={busy} onClick={async () => {
      if (!ticket) return; setBusy(true);
      const error = await dodgeRequest("match:dodge-requeue", ticket.matchId); setBusy(false);
      if (error === "kicked") router.push("/app");
      else if (error && error !== "waiting_duo") toast.error(en ? "Could not requeue. Try again." : "Não foi possível voltar à fila. Tente novamente.");
    }}>{busy ? "…" : ticket?.kicked ? en ? "Back to menu" : "Voltar ao menu" : en ? "Confirm and requeue" : "Confirmar e voltar à fila"}</Button></AlertDialogFooter>
  </AlertDialogContent></AlertDialog>;
}
