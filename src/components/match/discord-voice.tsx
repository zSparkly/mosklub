"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

export function DiscordVoiceLink({ matchId }: { matchId: string }) {
  const [room, setRoom] = useState<{ matchId: string; team: string; url: string | null; needsJoin?: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    const poll = async () => { try {
      const response = await fetch("/api/discord/voice", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      if (alive) setRoom(data.active && data.matchId === matchId ? data : null);
    } catch { /* Voice outages never interrupt the game. */ } };
    void poll(); const timer = setInterval(() => void poll(), 15_000);
    return () => { alive = false; clearInterval(timer); };
  }, [matchId]);
  return <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
    {room?.url ? <Button asChild><a href={room.url} target="_blank" rel="noopener noreferrer">Entrar no Discord · Time {room.team}</a></Button> : room?.needsJoin ? <><p>Entre no servidor MIX SA com seu Discord vinculado para receber acesso à sala do time.</p><Button asChild><a href="https://discord.gg/caTtDwBXhX" target="_blank" rel="noopener noreferrer">Entrar no servidor</a></Button></> : <p>Sua sala privada no Discord está sendo preparada. A partida continua normalmente.</p>}
  </div>;
}
