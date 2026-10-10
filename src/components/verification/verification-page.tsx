"use client";

import { useClerk } from "@clerk/nextjs";
import {
  Check,
  Clipboard,
  Clock3,
  ExternalLink,
  LogOut,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { PARTICIPATION_POLICY_VERSION } from "@/lib/eligibility";

type VerificationStatus =
  | "NOT_SUBMITTED"
  | "PENDING"
  | "REJECTED";

type Props = {
  mosklubId: string;
  nickname: string | null;
  status: VerificationStatus;
  rejectionReason: string | null;
  requestedAt: string | null;
};

const discordUrl =
  "https://discord.gg/4zzfSVmVbU";

export function VerificationPage({
  mosklubId,
  nickname,
  status,
  rejectionReason,
  requestedAt,
}: Props) {
  const router = useRouter();
  const [ageBand, setAgeBand] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const { signOut } = useClerk();

  const [submitting, setSubmitting] =
    useState(false);

  const [signingOut, setSigningOut] =
    useState(false);
  useEffect(() => {
    if (status !== "PENDING") return;
    const refresh = () => { if (document.visibilityState === "visible") router.refresh(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [router, status]);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(
        mosklubId,
      );

      toast.success(
        "mosKlub ID copiado.",
      );
    } catch {
      toast.error(
        "Não foi possível copiar o ID.",
      );
    }
  }

  async function handleSignOut() {
    if (signingOut) {
      return;
    }

    setSigningOut(true);

    try {
      await signOut({
        redirectUrl: "/",
      });
    } catch {
      toast.error(
        "Não foi possível sair da conta.",
      );

      setSigningOut(false);
    }
  }

  async function submitVerification() {
    if (submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        "/api/verification/submit",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ageBand, policyAccepted, policyVersion: PARTICIPATION_POLICY_VERSION }),
        },
      );

      const body = (await response
        .json()
        .catch(() => ({}))) as {
        error?: string;
      };

      if (response.ok) {
        toast.success(
          "Solicitação enviada para a moderação.",
        );

        router.refresh();
        return;
      }

      if (
        body.error ===
        "already_pending" || body.error === "already_pending_or_approved"
      ) {
        router.refresh();
        return;
      }

      if (
        body.error ===
        "already_approved"
      ) {
        router.push("/app");
        return;
      }
      if (body.error === "discord_required") {
        toast.error("Vincule seu Discord antes de enviar a solicitação.");
        router.push("/app/discord");
        return;
      }
      if (body.error === "participation_declaration_required") {
        toast.error("Selecione sua faixa etária e aceite as regras antes de confirmar o envio.");
        return;
      }

      toast.error(
        "Não foi possível enviar a solicitação.",
      );
    } catch {
      toast.error(
        "Não foi possível conectar ao servidor.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const pending =
    status === "PENDING";

  const rejected =
    status === "REJECTED";

  return (
    <main className="relative min-h-screen bg-background px-4 py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={signingOut}
          onClick={handleSignOut}
        >
          <LogOut className="size-4" />

          {signingOut
            ? "Saindo..."
            : "Sair"}
        </Button>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <header className="space-y-2 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full border bg-muted">
            <ShieldCheck className="size-6" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight">
            Verificação de conta
          </h1>

          <p className="text-sm text-muted-foreground">
            Olá
            {nickname
              ? `, ${nickname}`
              : ""}
            . Sua conta precisa ser
            verificada pela moderação antes
            de acessar o competitivo do
            mosKlub.
          </p>
        </header>

        <section className="rounded-xl border bg-card p-6">
          <p className="mb-2 text-sm font-medium text-muted-foreground">
            Seu mosKlub ID
          </p>

          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 rounded-lg border bg-muted/50 px-4 py-3 font-mono text-lg font-semibold tracking-wide">
              {mosklubId}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={copyId}
              aria-label="Copiar mosKlub ID"
            >
              <Clipboard className="size-4" />
            </Button>
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            Esse é o seu identificador
            público no mosKlub. Envie-o à
            moderação junto com as provas
            solicitadas.
          </p>
        </section>

        {pending ? (
          <section className="rounded-xl border bg-card p-6">
            <div className="flex gap-3">
              <Clock3 className="mt-0.5 size-5 shrink-0" />

              <div className="space-y-2">
                <h2 className="font-semibold">
                  Verificação pendente
                </h2>

                <p className="text-sm text-muted-foreground">
                  Sua solicitação foi registrada no site. Isso não envia as provas ao Discord nem aprova sua conta. Se ainda não enviou tudo, siga as instruções abaixo; depois aguarde a análise da moderação.
                </p>

                {requestedAt && (
                  <p className="text-xs text-muted-foreground">
                    Solicitação registrada em{" "}
                    {new Date(
                      requestedAt,
                    ).toLocaleString(
                      "pt-BR",
                    )}
                    .
                  </p>
                )}
              </div>
            </div>
          </section>
        ) : (
          <>
            {rejected && (
              <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-6">
                <div className="flex gap-3">
                  <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />

                  <div className="space-y-2">
                    <h2 className="font-semibold">
                      Verificação rejeitada
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      A moderação não conseguiu
                      aprovar sua verificação.
                    </p>

                    {rejectionReason && (
                      <div className="rounded-lg border bg-background/60 p-3 text-sm">
                        <span className="font-medium">
                          Motivo:{" "}
                        </span>

                        {rejectionReason}
                      </div>
                    )}

                    <p className="text-sm text-muted-foreground">
                      Corrija o problema,
                      envie novamente as provas
                      no Discord e depois clique
                      no botão abaixo.
                    </p>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
            <section className="rounded-xl border border-primary/40 bg-card p-6">
              <h2 className="mb-4 font-semibold">
                Como verificar sua conta
              </h2>

              <p className="mb-4 text-sm text-muted-foreground">No canal de verificação do Discord, envie seu UID do Marvel Rivals por escrito e uma print da sua tela de carreira, como no exemplo abaixo. Inclua também seu nickname oficial, seu peak elo (maior rank alcançado) e seu mosKlub ID.</p>
              <div className="mb-4 rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm">
                <p className="font-semibold text-foreground">Caminho no Discord: servidor da mosKa → canal de verificação → call de verificação para atendimento da moderação.</p>
                <p className="mt-2 text-foreground">Envie as informações e a print no canal de texto de verificação. Para o atendimento por voz, entre na call de verificação e siga a orientação da equipe.</p>
              </div>
              <p role="status" className="mb-4 rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm font-medium">{pending
                ? "Clicou antes de enviar as provas ou sem querer? Não precisa criar outra conta nem reenviar a solicitação no site. Entre no Discord pelo botão abaixo e envie as informações e a print com este mesmo mosKlub ID. As instruções continuam disponíveis até sua aprovação."
                : "Sua solicitação ainda não foi enviada no site. Postar a print no Discord não basta: preencha a declaração abaixo e clique em “Enviar solicitação para moderação”. Só depois seu perfil aparecerá na fila de verificações."}</p>
              <ol className="space-y-4 text-sm">
                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    1
                  </span>

                  <span>
                    Entre no Discord da mosKa.
                  </span>
                </li>

                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    2
                  </span>

                  <span>
                    Na mensagem, escreva seu UID do jogo, nickname oficial, peak elo e seu mosKlub ID:{" "}
                    <strong>
                      {mosklubId}
                    </strong>
                  </span>
                </li>

                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    3
                  </span>

                  <span>
                    Anexe uma print de Carreira → Visão geral (Career → Overview), mostrando seu nickname, UID e maior rank alcançado. O UID precisa estar escrito na mensagem também, não apenas na imagem.
                  </span>
                </li>

                <li className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    4
                  </span>

                  <span>
                    {pending ? "Sua solicitação no site já está registrada. Confira se enviou todas as provas no Discord e aguarde a moderação." : "Depois de enviar tudo, volte aqui e confirme o envio."}
                  </span>
                </li>
              </ol>

              <figure className="mt-6 overflow-hidden rounded-lg border bg-background">
                <a href="/verification/career-example.png" target="_blank" rel="noreferrer" aria-label="Abrir print de exemplo em tamanho completo">
                  <Image src="/verification/career-example.png" alt="Exemplo da tela Career Overview do Marvel Rivals: nickname e UID no topo e maior rank na seção Career Highest à esquerda." width={1919} height={1079} className="h-auto w-full" />
                </a>
                <figcaption className="p-3 text-xs text-muted-foreground">
                  Exemplo: o nickname e o UID aparecem no topo; o maior rank fica à esquerda, em Career Highest. Envie a print da sua própria conta e escreva seu próprio UID na mensagem. Clique na imagem para ampliar.
                </figcaption>
              </figure>

              {!pending && <fieldset className="mt-6 space-y-3 rounded-lg border p-4">
                <legend className="px-2 font-semibold">Regras de participação · 16+</legend>
                <label className="block text-sm" htmlFor="participation-age">Sua faixa etária (não será exibida no perfil)</label>
                <select id="participation-age" value={ageBand} disabled={submitting}
                  onChange={(event) => { setAgeBand(event.target.value); setPolicyAccepted(false); }}
                  className="w-full rounded-md border bg-background p-2 text-sm">
                  <option value="">Selecione</option>
                  <option value="UNDER_16">Menos de 16 anos</option>
                  <option value="16_17">16 ou 17 anos</option>
                  <option value="18_PLUS">18 anos ou mais</option>
                </select>
                {ageBand === "UNDER_16" && <p role="alert" className="text-sm text-destructive">A participação nesta versão da comunidade é permitida somente a partir de 16 anos.</p>}
                {ageBand === "16_17" && <p className="text-sm text-muted-foreground">Antes da aprovação, peça ao seu responsável legal que entre em contato diretamente com a moderação no Discord por atendimento privado. A moderação precisa confirmar a autorização. Não publique documentos, idade ou dados do responsável no canal de verificação.</p>}
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={policyAccepted} disabled={submitting || !["16_17", "18_PLUS"].includes(ageBand)} onChange={(event) => setPolicyAccepted(event.target.checked)} />
                  Declaro que a faixa etária informada é verdadeira e aceito a regra de participação a partir de 16 anos. Se tenho 16 ou 17 anos, entendo que a autorização do responsável deve ser confirmada pela moderação antes de participar.
                </label>
              </fieldset>}
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                {discordUrl && (
                  <Button
                    asChild
                    variant="outline"
                    className="sm:flex-1"
                  >
                    <a
                      href={discordUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink className="size-4" />
                      Entrar no Discord
                    </a>
                  </Button>
                )}

                {!pending && <Button
                  type="button"
                  className="sm:flex-1"
                  disabled={submitting || !policyAccepted || !["16_17", "18_PLUS"].includes(ageBand)}
                  onClick={
                    submitVerification
                  }
                >
                  {submitting ? (
                    "Enviando..."
                  ) : (
                    <>
                      <Check className="size-4" />
                      Enviar solicitação para moderação
                    </>
                  )}
                </Button>}
              </div>
            </section>
      </div>
    </main>
  );
}
