"use client";
import { useUser, SignOutButton } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConnectDiscord() {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function connect() {
    if (!user) return;
    setBusy(true); setError("");
    try {
      const account = await user.createExternalAccount({ strategy: "oauth_discord", redirectUrl: `${location.origin}/app/discord` });
      const url = account.verification?.externalVerificationRedirectURL;
      if (url) location.assign(url.toString());
      else { await user.reload(); location.assign("/app/discord?check=1"); }
    } catch { setError("Não foi possível conectar. Se este Discord já pertence a outra conta, entre na conta original ou procure a staff."); setBusy(false); }
  }
  return <div className="mx-auto flex max-w-lg flex-col gap-4 rounded-xl border border-border bg-card p-6">
    <h1 className="text-2xl font-bold">Conecte seu Discord</h1>
    <p>Agora o Discord é obrigatório no mosKlub. Vincule sua conta para acessar o site e receber acesso à sala privada do seu time. Seu perfil e seus pontos serão mantidos.</p>
    <Button disabled={!user || busy} onClick={connect}>{busy ? "Conectando…" : "Vincular Discord"}</Button>
    {error && <p role="alert" className="text-danger">{error}</p>}
    <SignOutButton><Button variant="outline">Sair e usar outra conta</Button></SignOutButton>
  </div>;
}
