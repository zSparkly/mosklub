"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { canDodge, dodgeCost } from "@/lib/game/dodge";
import type { LiveMatch } from "@/lib/game/types";
import { useLive } from "@/lib/live/store";
import { dodgeRequest } from "@/lib/live/socket";
import { useServerNow, mmss } from "@/lib/use-now";
export function DodgeButton({ m, meId }: { m: LiveMatch; meId: string }) {
  const now = useServerNow(500);
  const en = useLocale() === "en";
  const duration = useLive(s => s.s?.me.nextPenaltyMs ?? 300000);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const allowed = canDodge(m, meId, now);
  if (!m.dodgeDeadline || !m.playerIds.includes(meId) || !["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"].includes(m.status)) return null;
  return <AlertDialog open={open} onOpenChange={setOpen}>
    <AlertDialogTrigger asChild><Button variant="destructive" disabled={!allowed || busy}>{en ? "Dodge / quit" : "Dodge / quitar"} · {allowed ? mmss(m.dodgeDeadline - now) : en ? "Window closed" : "Prazo encerrado"}</Button></AlertDialogTrigger>
    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{en ? "Cancel this match?" : "Quer realmente dar Dodge?"}</AlertDialogTitle>
      <AlertDialogDescription>{en ? `You will lose ${Math.abs(dodgeCost(m, meId))} points (1.5 losses) and cannot queue for ${duration / 60000} minutes. The match will be cancelled for everyone. Repeat penalties increase up to 24 hours.` : `Você perderá ${Math.abs(dodgeCost(m, meId))} pontos (1,5 derrota) e ficará ${duration / 60000} minutos sem puxar partida. A partida será cancelada para todos. Punições repetidas aumentam até 24 horas.`}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={busy}>{en ? "Stay" : "Continuar na partida"}</AlertDialogCancel><Button variant="destructive" disabled={busy || !allowed} onClick={async () => {
        setBusy(true); const error = await dodgeRequest("match:dodge", m.id); setBusy(false);
        if (error) toast.error(en ? "Could not dodge. Check the deadline and try again." : "Não foi possível dar Dodge. Confira o prazo e tente novamente.");
        else setOpen(false);
      }}>{busy ? "…" : en ? "Confirm dodge" : "Confirmar Dodge"}</Button></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
