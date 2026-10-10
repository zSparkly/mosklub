"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useLive } from "@/lib/live/store";
import { mmss, useServerNow } from "@/lib/use-now";

/** Only the selected host sees this; no changes to cancellation or permissions. */
export function HostReminder() {
  const live = useLive(state => state.s);
  const connected = useLive(state => state.connected);
  const match = live?.match;
  const active = connected && match?.status === "LOBBY_CREATING" && match.hostId === live?.me.id && !match.lobbyCode;
  const [muted, setMuted] = useState(false);
  const now = useServerNow(1000);
  const en = useLocale() === "en";
  const router = useRouter();

  useEffect(() => {
    if (!active || muted) return;
    let audio: AudioContext | null = null;
    let lastPlayed = 0;
    let disposed = false;
    const beep = async () => {
      if (disposed || Date.now() - lastPlayed < 10_000) return;
      try {
        audio ??= new AudioContext();
        if (audio.state === "suspended") await audio.resume();
        if (disposed || audio.state !== "running" || Date.now() - lastPlayed < 10_000) return;
        lastPlayed = Date.now();
        for (const offset of [0, 0.22]) {
          const tone = audio.createOscillator();
          const gain = audio.createGain();
          const start = audio.currentTime + offset;
          tone.frequency.value = 740;
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(0.07, start + 0.02);
          gain.gain.linearRampToValueAtTime(0, start + 0.17);
          tone.connect(gain); gain.connect(audio.destination);
          tone.start(start); tone.stop(start + 0.18);
          tone.onended = () => { tone.disconnect(); gain.disconnect(); };
        }
      } catch { /* Browser may require a click before allowing audio. */ }
    };
    const interacted = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-host-controls]")) return;
      void beep();
    };
    void beep();
    const timer = setInterval(() => void beep(), 15_000);
    document.addEventListener("pointerdown", interacted);
    document.addEventListener("keydown", interacted);
    return () => {
      disposed = true; clearInterval(timer);
      document.removeEventListener("pointerdown", interacted);
      document.removeEventListener("keydown", interacted);
      if (audio) void audio.close().catch(() => {});
    };
  }, [active, muted, match?.id]);

  if (!active) return null;
  const focusRoom = () => {
    const input = document.getElementById("lobby-code");
    if (input) { input.scrollIntoView({ behavior: "smooth", block: "center" }); input.focus(); }
    else router.push("/app/match");
  };
  return (
    <aside data-host-controls role="alert" className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-xl border-2 border-red-400 bg-red-950 p-4 text-white shadow-2xl motion-safe:animate-pulse">
      <p className="text-lg font-black">🚨 {en ? "YOU ARE THE HOST!" : "VOCÊ É O HOST!"}</p>
      <p className="mt-1 text-sm">{en ? "Create the room in Marvel Rivals and send its name here. Without it, this match will be cancelled." : "Crie a sala no Marvel Rivals e envie o nome aqui. Sem isso, esta partida será cancelada."}</p>
      <p className="mt-2 font-mono font-bold">{en ? "Time remaining:" : "Tempo restante:"} {mmss(Math.max(0, (match.lobbyDeadline ?? now) - now))}</p>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={focusRoom} className="rounded-lg bg-white px-4 py-2 font-bold text-red-950">{en ? "Enter room name" : "Preencher nome da sala"}</button>
        <button onClick={() => setMuted(!muted)} aria-pressed={muted} className="text-xs underline">{muted ? (en ? "Enable sound" : "Ativar som") : (en ? "Mute sound" : "Silenciar som")}</button>
      </div>
    </aside>
  );
}
