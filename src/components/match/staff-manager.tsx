"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
type Row = { id: string; nickname: string | null; mosklubId: string; role: string };
export function StaffManager({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  async function promote() {
    if (!selected || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/staff/promote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ playerId: selected.id }) });
      if (!response.ok) throw new Error();
      toast.success("Conta promovida a ADMIN."); setSelected(null); router.refresh();
    } catch { toast.error("Não foi possível promover. Atualize a lista e tente novamente."); }
    finally { setBusy(false); }
  }
  return <section className="space-y-5">
    <h1 className="text-2xl font-bold">Gerenciar staff</h1>
    <p>Somente o OWNER pode promover contas. ADMIN pode validar jogadores pendentes e acessar a moderação, mas não pode conceder permissões de staff.</p>
    <Input aria-label="Buscar jogador" placeholder="Buscar apelido ou mosKlub ID" value={search} onChange={event => setSearch(event.target.value)} />
    <div className="space-y-2">{rows.filter(row => `${row.nickname ?? ""} ${row.mosklubId}`.toLowerCase().includes(search.toLowerCase())).map(row => <div key={row.id} className="flex items-center justify-between gap-3 rounded-lg border p-4">
      <div><strong>{row.nickname ?? "Sem apelido"}</strong><p className="text-sm text-muted-foreground">{row.mosklubId} · {row.role}</p></div>
      {["PLAYER", "MOD"].includes(row.role) && <Button disabled={busy} onClick={() => setSelected(row)}>Promover a ADMIN</Button>}
    </div>)}</div>
    {selected && <div role="dialog" aria-modal="true" aria-labelledby="staff-confirm" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"><div className="max-w-lg space-y-4 rounded-xl border bg-background p-6">
      <h2 id="staff-confirm" className="font-bold">Promover {selected.nickname ?? selected.mosklubId}?</h2>
      <p>Esta conta poderá aprovar jogadores, revisar partidas e usar as ferramentas de moderação. Confirme o apelido e o ID antes de continuar.</p>
      <p className="font-mono">{selected.mosklubId}</p><div className="flex gap-3"><Button variant="outline" disabled={busy} onClick={() => setSelected(null)}>Cancelar</Button><Button disabled={busy} onClick={promote}>{busy ? "Promovendo..." : "Confirmar ADMIN"}</Button></div>
    </div></div>}
  </section>;
}
