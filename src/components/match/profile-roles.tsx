"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { PLAYER_ROLES, ROLE_LABELS, validRoles, toggleRole } from "@/lib/game/player-roles";
import type { PlayerRole } from "@/lib/game/types";
import { toast } from "sonner";
export function ProfileRoles({initial}: {initial:PlayerRole[]}) {
  const [roles,setRoles] = useState(initial.filter(r=>PLAYER_ROLES.includes(r)));
  const [saving,setSaving] = useState(false);
  const router = useRouter();
  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/profile/roles",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({roles})});
      if (!res.ok) throw new Error();
      toast.success("Funções atualizadas."); router.refresh();
    } catch {toast.error("Não foi possível salvar suas funções.");}
    finally {setSaving(false);}
  }
  return <fieldset className="rounded-lg border border-border bg-card p-4">
    <legend className="px-2 text-sm">Suas especializações</legend>
    <p className="mb-3 text-sm text-muted-foreground">Selecione somente as funções que aceita jogar. Flex DPS não inclui Tank ou Suporte. Cada time terá 2 Tanks e pelo menos 2 Suportes.</p>
    <p className="mb-3 text-xs text-muted-foreground">Mudanças valem para a próxima entrada na fila. Se já estiver buscando, saia e entre novamente após salvar.</p>
    <div className="flex flex-wrap gap-2">{PLAYER_ROLES.map(role => <button key={role} type="button" disabled={saving} aria-pressed={roles.includes(role)} onClick={() => setRoles(current => toggleRole(current,role))} className={`rounded-md border px-3 py-2 text-sm ${roles.includes(role)?"border-primary bg-primary text-primary-foreground":"border-border"}`}>{ROLE_LABELS[role]}</button>)}
    <button type="button" disabled={saving||!validRoles(roles)} onClick={() => void save()} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">{saving ? "Salvando…" : "Salvar funções"}</button></div>
  </fieldset>;
}
