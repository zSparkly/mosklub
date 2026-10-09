"use client";
import { useSignIn } from "@clerk/nextjs";
import { useState, type FormEvent } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export function ForgotPassword() {
  const {isLoaded,signIn,setActive} = useSignIn();
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [code,setCode] = useState("");
  const [password,setPassword] = useState("");
  const [sent,setSent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function submit(event:FormEvent) {
    event.preventDefault();
    if (!isLoaded || !signIn || busy) return;
    setBusy(true); setError("");
    try {
      if (!sent) {
        await signIn.create({strategy:"reset_password_email_code",identifier:email.trim()});
        setSent(true);
      } else {
        const result = await signIn.attemptFirstFactor({strategy:"reset_password_email_code",code,password});
        if (result.status === "complete") {
          await setActive({session:result.createdSessionId}); router.replace("/app");
        } else setError("Confirme a autenticação adicional na tela de login para continuar.");
      }
    } catch (err) {
      const detail = err as {errors?:{longMessage?:string}[]};
      setError(detail.errors?.[0]?.longMessage ?? "Não foi possível recuperar a senha. Confira seus dados e tente novamente.");
    } finally {setBusy(false);}
  }
  return <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-card p-6">
    <h1 className="text-xl font-semibold">Esqueci minha senha</h1>
    {!sent ? <><label htmlFor="recovery-email">E-mail da sua conta</label><Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} /></> : <>
      <p className="text-sm text-muted-foreground">Confira o código enviado para seu e-mail.</p>
      <label htmlFor="recovery-code">Código de verificação</label><Input id="recovery-code" autoComplete="one-time-code" inputMode="numeric" required value={code} onChange={e=>setCode(e.target.value)} />
      <label htmlFor="recovery-password">Nova senha</label><Input id="recovery-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} />
    </>}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    <Button disabled={!isLoaded || busy}>{busy?"Aguarde…":sent?"Redefinir senha":"Enviar código"}</Button>
    <Link href="/sign-in" className="text-center text-sm text-primary">Voltar ao login</Link>
  </form>;
}
