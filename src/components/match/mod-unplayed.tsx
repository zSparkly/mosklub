"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { unplayedAccountsAction } from "@/app/[locale]/app/(shell)/mod/actions";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Result = Awaited<ReturnType<typeof unplayedAccountsAction>>;
export function ModUnplayed() {
  const locale = useLocale();
  const en = locale === "en";
  const [result, setResult] = useState<Result | null>(null);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const request = useRef(0);
  async function load(page: number, q: string) {
    const id = ++request.current;
    setPending(true); setError(false);
    try { const data = await unplayedAccountsAction(page, q); if (id === request.current) setResult(data); }
    catch { if (id === request.current) setError(true); }
    finally { if (id === request.current) setPending(false); }
  }
  useEffect(() => { void load(1, ""); return () => { request.current++; }; }, []);
  return <section className="flex flex-col gap-3" aria-busy={pending}>
    <h2 className="font-semibold">{en ? "Accounts that have never played" : "Contas que nunca jogaram"}</h2>
    <p className="text-muted-foreground text-sm">{en ? "All seasons. Player accounts only; excludes bots, staff, recorded games and active matches. Cancelled games that started are also excluded. Review only: no automatic bans or deletion." : "Histórico de todas as seasons. Apenas jogadores: exclui bots, staff, partidas contabilizadas e partidas ativas. Partidas canceladas que chegaram a iniciar também ficam de fora. Lista para revisão: não bane nem exclui automaticamente."}</p>
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); setTerm(query); void load(1, query); }}>
      <Input aria-label={en ? "Search accounts" : "Buscar contas"} placeholder={en ? "Name or MSK ID" : "Nome, apelido ou MSK ID"} maxLength={100} value={query} onChange={e => setQuery(e.target.value)} />
      <Button disabled={pending}>{en ? "Search" : "Buscar"}</Button>
      <Button type="button" variant="outline" disabled={pending} onClick={() => void load(result?.page ?? 1, term)}>{en ? "Refresh" : "Atualizar"}</Button>
    </form>
    {error ? <p role="alert">{en ? "Could not load accounts. Try refreshing." : "Não foi possível carregar as contas. Tente atualizar."}</p> : null}
    <p role="status" className="text-muted-foreground text-sm">{pending ? (en ? "Loading…" : "Carregando…") : result ? `${result.total} ${en ? "accounts" : "contas"}` : ""}</p>
    {result && !error && <>
      <ul className="divide-border rounded-lg border divide-y">
        {result.rows.map(p => <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div><Link className="font-semibold hover:underline" href={`/app/profile/${p.id}`}>{p.nickname || p.name}</Link>
            <p className="text-muted-foreground text-xs">{p.mosklubId} · {p.name}</p>
            <p className="text-muted-foreground text-xs">{en ? "Created" : "Criada em"}: {new Date(p.createdAt).toLocaleDateString(locale, { timeZone: "America/Sao_Paulo" })} · {p.verificationStatus}</p>
          </div>
          <span className="text-muted-foreground text-sm">{en ? "0 games" : "0 partidas"}{p.bannedUntil && new Date(p.bannedUntil).getTime() > Date.now() ? (en ? " · Banned" : " · Banida") : ""}</span>
        </li>)}
      </ul>
      {!result.rows.length && <p className="text-muted-foreground text-sm">{en ? "No accounts found." : "Nenhuma conta encontrada."}</p>}
      <div className="flex items-center gap-3"><Button variant="outline" disabled={pending || result.page <= 1} onClick={() => void load(result.page - 1, term)}>{en ? "Previous" : "Anterior"}</Button><span>{result.page}/{result.totalPages}</span><Button variant="outline" disabled={pending || result.page >= result.totalPages} onClick={() => void load(result.page + 1, term)}>{en ? "Next" : "Próximo"}</Button></div>
    </>}
  </section>;
}
