"use client";

import { useUser, SignOutButton } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { ROLES } from "@/lib/game/onboarding";
import { toggleRole, ROLE_LABELS, validRoles } from "@/lib/game/player-roles";
import type { PlayerRole } from "@/lib/game/types";
import { cn } from "@/lib/utils";

export function OnboardingForm() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const { user } = useUser();

  const [nickname, setNickname] = useState("");
  const [roles, setRoles] = useState<PlayerRole[]>([]);
  const [saving, setSaving] = useState(false);
  const [newProfileConfirmed, setNewProfileConfirmed] = useState(false);

  useEffect(() => {
    if (!user || nickname) {
      return;
    }

    setNickname(
      user.username ??
        user.firstName ??
        "",
    );
  }, [user, nickname]);

  async function finish() {
    if (!newProfileConfirmed) return;
    const cleanNickname = nickname.trim();

    if (!cleanNickname) {
      toast.error("Escolha um nickname.");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          nickname: cleanNickname,
          playRoles: roles,
        }),
      });

      if (res.ok) {
        router.push("/app");
        return;
      }

      const body = (await res
        .json()
        .catch(() => ({}))) as {
        error?: string;
      };

      if (body.error === "already") {
        toast.error(
          "Sua conta do mosKlub já foi criada.",
        );
        return;
      }

      toast.error(
        "Não foi possível criar seu perfil.",
      );
    } catch {
      toast.error(
        "Não foi possível conectar ao servidor.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-panel border border-line-strong bg-surface-2/90 p-6 shadow-card backdrop-blur md:p-8">
      <div className="flex flex-col gap-5">
        <div>
          <p className="eyebrow">
            mosKlub
          </p>

          <h1 className="mt-2 text-2xl font-bold">
            Crie seu perfil
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Escolha como você quer aparecer no
            mosKlub. Sua conta do Marvel Rivals
            será verificada separadamente pela
            nossa equipe.
          </p>
        </div>

        <div className="rounded-card border border-primary/40 bg-primary/10 p-4 text-sm">
          <p className="font-semibold">Já tem perfil, pontos ou partidas no mosKlub?</p>
          <p className="mt-2">Não crie outro perfil. Saia e entre pelo Google ou e-mail usado originalmente; depois vincule o Discord. Esta identidade de login ainda não tem um perfil associado.</p>
          <SignOutButton redirectUrl="/sign-in"><Button variant="outline" className="mt-3">Entrar na minha conta original</Button></SignOutButton>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nick">
            Nickname
          </Label>

          <Input
            id="nick"
            maxLength={24}
            required
            autoComplete="off"
            value={nickname}
            onChange={(e) =>
              setNickname(e.target.value)
            }
            className="h-11"
          />

          <p className="text-xs text-muted-foreground">
            Esse é seu nome público dentro do
            mosKlub. Não precisa ser igual ao seu
            nick do Marvel Rivals.
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">
            Escolha as especializações que aceita jogar
          </legend>

          <div className="grid grid-cols-2 gap-2">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={roles.includes(r)}
                onClick={() => setRoles(current => toggleRole(current, r))}
                className={cn(
                  "rounded-md border px-2 py-2.5 text-sm font-semibold transition-colors",
                  roles.includes(r)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted hover:border-primary/60",
                )}
              >
                {ROLE_LABELS[r]}
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Você só será escalado nas funções selecionadas. Flex DPS não inclui Tank ou Suporte.
          </p>
        </fieldset>

        <div className="rounded-card border border-border bg-muted/40 p-4">
          <p className="text-sm font-medium">
            Verificação do Marvel Rivals
          </p>

          <p className="mt-1 text-sm text-muted-foreground">
            Depois de criar seu perfil, você
            receberá um mosKlub ID. Ele será usado
            para verificar sua conta do jogo pelo
            Discord.
          </p>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={newProfileConfirmed} onChange={e => setNewProfileConfirmed(e.target.checked)} className="mt-1" />
          <span>Sou novo no mosKlub e quero criar meu primeiro perfil. Não estou tentando recuperar uma conta existente.</span>
        </label>

        <Button
          type="button"
          onClick={() => void finish()}
          disabled={
            saving || !nickname.trim() || !newProfileConfirmed || !validRoles(roles)
          }
          className="h-12 font-display text-base"
        >
          {saving ? <Spinner /> : null}
          Criar perfil
        </Button>
      </div>
    </div>
  );
}
