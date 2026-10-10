"use client";
import { useUser, useReverification, SignOutButton } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConnectDiscord() {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const connectAccount = useReverification(async () => {
    if (!user) return;
    await user.reload();
    const existing = user.externalAccounts.find(a => ["discord", "oauth_discord"].includes(a.provider));
    const redirectUrl = `${location.origin}/app/discord`;
    if (existing?.verification?.status === "verified") return existing;
    if (existing) return existing.reauthorize({ redirectUrl });
    return user.createExternalAccount({ strategy: "oauth_discord", redirectUrl });
  });
  async function connect() {
    if (!user) return;
    setBusy(true); setError("");
    try {
      const account = await connectAccount();
      if (!account) { setBusy(false); return; }
      const url = account.verification?.externalVerificationRedirectURL;
      if (url) location.assign(url.toString());
      else { await user.reload(); location.assign("/app/discord?check=1"); }
    } catch (cause) {
      const code = (cause as { errors?: { code?: string }[] })?.errors?.[0]?.code;
      const safeCode = code && /^[a-z_]{1,80}$/.test(code) ? code : "unknown";
      setError(safeCode === "external_account_exists" || safeCode === "identification_exists"
        ? "Este Discord já está vinculado a outra conta. Entre na conta original ou procure a staff."
        : `Não foi possível vincular o Discord. Tente novamente. Se continuar, informe à staff este código: ${safeCode}.`);
      setBusy(false);
    }
  }
  return <div className="mx-auto flex max-w-lg flex-col gap-4 rounded-xl border border-border bg-card p-6">
    <h1 className="text-2xl font-bold">Conecte seu Discord</h1>
    <p>Agora o Discord é obrigatório no mosKlub. Vincule sua conta para acessar o site e receber acesso à sala privada do seu time. Seu perfil e seus pontos serão mantidos.</p>
    <Button disabled={!user || busy} onClick={connect}>{busy ? "Conectando…" : "Vincular Discord"}</Button>
    {error && <p role="alert" className="text-danger">{error}</p>}
    <SignOutButton><Button variant="outline">Sair e usar outra conta</Button></SignOutButton>
  </div>;
}
