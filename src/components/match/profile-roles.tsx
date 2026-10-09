"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { PLAYER_ROLES, toggleRole } from "@/lib/game/player-roles";
import type { PlayerRole } from "@/lib/game/types";
import { toast } from "sonner";
export function ProfileRoles({initial}: {initial:PlayerRole[]}) {
  const [roles,setRoles] = useState(initial);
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
    <legend className="px-2 text-sm">Suas funções — até duas; FLEX é exclusivo</legend>
    <div className="flex flex-wrap gap-2">{PLAYER_ROLES.map(role => <button key={role} type="button" disabled={saving} aria-pressed={roles.includes(role)} onClick={() => setRoles(current => toggleRole(current,role))} className={`rounded-md border px-3 py-2 text-sm ${roles.includes(role)?"border-primary bg-primary text-primary-foreground":"border-border"}`}>{role}</button>)}
    <button type="button" disabled={saving} onClick={() => void save()} className="rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">{saving ? "Salvando…" : "Salvar funções"}</button></div>
  </fieldset>;
}
