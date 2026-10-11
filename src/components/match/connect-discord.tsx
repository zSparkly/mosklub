"use client";
import { useUser, useReverification, SignOutButton } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { discordLinkError } from "@/lib/discord-link-errors";

export function ConnectDiscord() {
  const { user } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const checkedUser = useRef<string | null>(null);
  useEffect(() => {
    const failure = new URLSearchParams(location.search).get("link_error");
    if (failure) setError(failure === "claimed"
      ? "Este Discord já está vinculado a outro perfil. Procure a staff; não crie outra conta."
      : failure === "cancelled" ? "Autorização cancelada. Clique em Vincular Discord para tentar novamente."
      : "Não foi possível concluir a vinculação. Entre novamente na sua conta original e tente outra vez.");
  }, []);
  useEffect(() => {
    if (!user || checkedUser.current === user.id) return;
    checkedUser.current = user.id;
    const account = user.externalAccounts.find(a => ["discord", "oauth_discord"].includes(a.provider));
    const code = account?.verification?.error?.code
      ?? (account?.verification?.status === "expired" ? "expired" : undefined);
    if (code) setError(discordLinkError(code));
  }, [user]);
  const attempt = useRef(0);
  const active = useRef(false);
  useEffect(() => () => { attempt.current++; active.current = false; }, []);
  const connectAccount = useReverification(async () => {
    if (!user) return;
    await user.reload();
    const existing = user.externalAccounts.find(a => ["discord", "oauth_discord"].includes(a.provider));
    const redirectUrl = `${location.origin}/app/discord`;
    if (existing?.verification?.status === "verified") return existing;
    if (existing) return existing.reauthorize({ redirectUrl, oidcPrompt: "consent" });
    return user.createExternalAccount({ strategy: "oauth_discord", redirectUrl, oidcPrompt: "consent" });
  });
  async function connect() {
    if (!user || active.current) return;
    active.current = true;
    const currentAttempt = ++attempt.current;
    setBusy(true); setError("");
    // Ignore late results after timeout instead of navigating from an old attempt.
    const timer = window.setTimeout(() => {
      if (attempt.current !== currentAttempt) return;
      attempt.current++; active.current = false;
      setBusy(false); setError(discordLinkError("timeout"));
    }, 60_000);
    try {
      const response = await fetch("/api/discord/link/start", { method: "POST" });
      const direct = await response.json();
      if (response.ok && typeof direct.url === "string") { location.assign(direct.url); return; }
      if (response.status !== 503) { setError("Não foi possível iniciar a vinculação. Entre novamente na sua conta original e tente outra vez."); return; }
      const account = await connectAccount();
      if (attempt.current !== currentAttempt) return;
      if (!account) { setError(discordLinkError("incomplete")); return; }
      if (account.verification?.status === "verified") { location.assign("/app/discord?check=1"); return; }
      const failure = account.verification?.error?.code;
      if (failure) { setError(discordLinkError(failure)); return; }
      const url = account.verification?.externalVerificationRedirectURL;
      if (url) location.assign(url.toString());
      else setError(discordLinkError("incomplete"));
    } catch (cause) {
      if (attempt.current !== currentAttempt) return;
      const code = (cause as { errors?: { code?: string }[] })?.errors?.[0]?.code;
      setError(discordLinkError(code));
    } finally {
      window.clearTimeout(timer);
      if (attempt.current === currentAttempt) { active.current = false; setBusy(false); }
    }
  }
  return <div className="mx-auto flex max-w-lg flex-col gap-4 rounded-xl border border-border bg-card p-6">
    <h1 className="text-2xl font-bold">Conecte seu Discord</h1>
    <p>Agora o Discord é obrigatório no mosKlub. Vincule sua conta para acessar o site e receber acesso à sala privada do seu time. Seu perfil e seus pontos serão mantidos.</p>
    <p className="text-sm text-muted-foreground">Já tinha conta pelo Google ou e-mail? Continue usando essa mesma conta. O botão abaixo apenas adiciona o Discord ao perfil atual; não cria outro perfil.</p>
    <Button disabled={!user || busy} onClick={connect}>{busy ? "Conectando…" : "Vincular Discord"}</Button>
    {error && <p role="alert" className="text-danger">{error}</p>}
    <SignOutButton><Button variant="outline">Sair e usar outra conta</Button></SignOutButton>
  </div>;
}
