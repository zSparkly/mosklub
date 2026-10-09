"use client";

import { useUser } from "@clerk/nextjs";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { ROLES } from "@/lib/game/onboarding";
import { toggleRole } from "@/lib/game/player-roles";
import type { PlayerRole } from "@/lib/game/types";
import { cn } from "@/lib/utils";

export function OnboardingForm() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const { user } = useUser();

  const [nickname, setNickname] = useState("");
  const [roles, setRoles] = useState<PlayerRole[]>(["FLEX"]);
  const [saving, setSaving] = useState(false);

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
            Escolha até duas funções (FLEX é exclusivo)
          </legend>

          <div className="grid grid-cols-4 gap-2">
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
                {t(`roles.${r}`)}
              </button>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Isso serve apenas para o seu perfil.
            Não define nem verifica seu rank.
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

        <Button
          type="button"
          onClick={() => void finish()}
          disabled={
            saving || !nickname.trim()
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
