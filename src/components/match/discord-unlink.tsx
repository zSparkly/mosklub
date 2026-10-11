"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { unlinkDiscordRequest } from "@/lib/live/socket";

export function DiscordUnlink() {
  const en = useLocale() === "en";
  const [open,setOpen] = useState(false), [busy,setBusy] = useState(false), [error,setError] = useState("");
  async function unlink() {
    setBusy(true); setError("");
    const result = await unlinkDiscordRequest();
    if (!result) { window.location.assign("/app/discord?check=1"); return; }
    setBusy(false);
    setError(result === "only_login" ? (en ? "Add and verify another login method in account settings first (Google or password)." : "Adicione e verifique outro método de login nas configurações da conta primeiro (Google ou senha).") : result === "busy" ? (en ? "Leave the queue or wait for your current match to end." : "Saia da fila ou aguarde sua partida atual terminar antes de desvincular.") : (en ? "Could not unlink. Check your connection and try again." : "Não foi possível desvincular. Confira sua conexão e tente novamente."));
  }
  return <>
    <Button variant="outline" size="sm" onClick={()=>{setError("");setOpen(true);}}>{en?"Unlink Discord":"Desvincular Discord"}</Button>
    <Dialog open={open} onOpenChange={v=>{if(!busy)setOpen(v);}}><DialogContent><DialogHeader>
      <DialogTitle>{en?"Unlink Discord?":"Desvincular Discord?"}</DialogTitle>
      <DialogDescription>{en?"Your profile, points and match history will be preserved. You must link the correct Discord before playing again. If Discord is your only login method, add another verified method first." : "Seu perfil, pontos e histórico serão mantidos. Você precisará vincular o Discord correto para voltar a jogar. Se o Discord for seu único método de login, adicione outro método verificado primeiro."}</DialogDescription>
    </DialogHeader>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>setOpen(false)}>{en?"Cancel":"Cancelar"}</Button><Button variant="destructive" disabled={busy} onClick={()=>void unlink()}>{busy?(en?"Unlinking…":"Desvinculando…"):(en?"Confirm unlink":"Confirmar desvinculação")}</Button></div></DialogContent></Dialog>
  </>;
}
