"use client";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { COMMUNITY_EVENT, communityEventActive } from "@/lib/community-event";

export function CommunitySurprise({playerId}:{playerId:string}) {
  const [open,setOpen] = useState(false);
  const lastClosed = useRef(0);
  const key = `${COMMUNITY_EVENT.id}:${playerId}`;
  useEffect(()=>{
    const check = () => {
      if (!communityEventActive()) { setOpen(false); return; }
      let closedAt = lastClosed.current;
      try { closedAt = Math.max(closedAt,Number(localStorage.getItem(key)) || 0); } catch {}
      if (Date.now() - closedAt >= COMMUNITY_EVENT.repeatAfterMs) setOpen(true);
    };
    check();
    const interval = setInterval(check,1000);
    const timer = setTimeout(()=>setOpen(false),Math.max(0,Date.parse(COMMUNITY_EVENT.expiresAt)-Date.now()));
    return ()=>{clearTimeout(timer);clearInterval(interval);};
  },[key]);
  useEffect(()=>{
    if (!open || !window.AudioContext) return;
    const audio = new AudioContext();
    let played = false, disposed = false;
    const play = async () => {
      try {
        await audio.resume();
        if (disposed || played || audio.state !== "running") return;
        played = true;
        // Short birthday melody, soft volume, no external audio or tracking.
        const notes = [[261.63,.22],[261.63,.22],[293.66,.44],[261.63,.44],[349.23,.44],[329.63,.66],
          [261.63,.22],[261.63,.22],[293.66,.44],[261.63,.44],[392,.44],[349.23,.66]];
        let at = audio.currentTime + .05;
        for (const [frequency,duration] of notes) {
          const oscillator = audio.createOscillator(), gain = audio.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0,at);
          gain.gain.linearRampToValueAtTime(.06,at+.02);
          gain.gain.exponentialRampToValueAtTime(.001,at+duration-.01);
          oscillator.connect(gain);gain.connect(audio.destination);
          oscillator.start(at);oscillator.stop(at+duration);
          oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
          at += duration;
        }
        window.removeEventListener("pointerdown",play);
        window.removeEventListener("keydown",play);
      } catch { /* Browsers may require a user gesture before playing audio. */ }
    };
    window.addEventListener("pointerdown",play);
    window.addEventListener("keydown",play);
    void play();
    return ()=>{
      disposed=true;
      window.removeEventListener("pointerdown",play);
      window.removeEventListener("keydown",play);
      void audio.close().catch(()=>{});
    };
  },[open]);
  function close() {
    setOpen(false);
    lastClosed.current=Date.now();
    try { localStorage.setItem(key,String(Date.now())); } catch {}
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
