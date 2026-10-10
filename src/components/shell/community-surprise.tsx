"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { COMMUNITY_EVENT, communityEventActive } from "@/lib/community-event";

export function CommunitySurprise({playerId}:{playerId:string}) {
  const [open,setOpen] = useState(false);
  const key = `${COMMUNITY_EVENT.id}:${playerId}`;
  useEffect(()=>{
    let dismissed = false;
    try { dismissed = localStorage.getItem(key)==="read"; } catch {}
    setOpen(!dismissed && communityEventActive());
    const timer = setTimeout(()=>setOpen(false),Math.max(0,Date.parse(COMMUNITY_EVENT.expiresAt)-Date.now()));
    return ()=>clearTimeout(timer);
  },[key]);
  function close() {
    setOpen(false);
    try { localStorage.setItem(key,"read"); } catch {}
    void fetch("/api/community-event/dismiss",{method:"POST",keepalive:true}).catch(()=>{});
  }
  return <Dialog open={open} onOpenChange={value=>{if(!value)close();}}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto border-primary/40 sm:max-w-xl">
      <div className="text-center space-y-3">
        <p className="text-2xl" aria-hidden="true">🎂 👑 💜</p>
        <DialogTitle className="text-2xl font-bold">Feliz aniversário, DEMONZED!</DialogTitle>
        <DialogDescription>Hoje o mix tem uma missão especial: celebrar o nosso lorde supremo do SA.</DialogDescription>
      </div>
      <img src={COMMUNITY_EVENT.image} alt="DEMONZED celebrando seu aniversário com bolo e amigos" className="mx-auto max-h-[38dvh] w-full rounded-xl object-contain" />
      <div className="space-y-3 text-center text-sm leading-relaxed">
        <p>DEMONZED, obrigado por cada risada, cada momento e por toda a alegria que você traz para a nossa comunidade. O mix fica mais leve e mais divertido com você por perto. 💜</p>
        <p>Você é uma pessoa muito amada e especial. Que este novo ciclo venha cheio de saúde, carinho, conquistas e gente querida ao seu lado. Hoje, o lobby inteiro está no seu time!</p>
        <p className="text-lg font-bold text-primary">E que nunca falte muito !produto pra você! 🎉</p>
        <p className="text-muted-foreground">Com carinho, sua família do mosKlub. 🫶</p>
      </div>
      <button type="button" onClick={close} className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground">Lido com carinho 💜</button>
    </DialogContent>
  </Dialog>;
}
