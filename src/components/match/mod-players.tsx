"use client";

import { Search } from "lucide-react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { findPlayersAction, updatePlayerAction } from "@/app/[locale]/app/(shell)/mod/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RANKS, rankImg, type RankSlug } from "@/lib/game-data";
import { BADGES,badgeLabel } from "@/lib/game/badges";
import { ModUnplayed } from "./mod-unplayed";
import { reverifyPlayer } from "@/lib/live/socket";
import { useRouter } from "@/i18n/navigation";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

type Found = Awaited<ReturnType<typeof findPlayersAction>>[number];
const day = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export function ModPlayers() {
  const en = useLocale() === "en";
  const [unplayed, setUnplayed] = useState(false);
  const t = useTranslations("mod");
  const [q, setQ] = useState("");
  const [list, setList] = useState<Found[]>([]);
  const [pending, start] = useTransition();

  const search = () => start(async () => setList(await findPlayersAction(q)));

  return (
    <section className="flex flex-col gap-3" aria-label={t("players")}>
      <div className="flex flex-wrap gap-2">
        <Button variant={!unplayed ? "default" : "outline"} aria-pressed={!unplayed} onClick={() => setUnplayed(false)}>{en ? "Manage players" : "Gerenciar jogadores"}</Button>
        <Button variant={unplayed ? "default" : "outline"} aria-pressed={unplayed} onClick={() => setUnplayed(true)}>{en ? "Never played" : "Nunca jogaram"}</Button>
      </div>
      {unplayed ? <ModUnplayed /> : <>
      <form className="relative" onSubmit={(e) => (e.preventDefault(), search())}>
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("playerSearch")} className="h-11 pl-9" />
      </form>
      {list.length === 0 ? (
        <p className="border-border/70 bg-card/35 text-muted-foreground rounded-lg border px-4 py-6 text-center text-sm">{pending ? "…" : t("playerHint")}</p>
      ) : (
        <ul className="border-border/70 divide-border/50 flex flex-col divide-y overflow-hidden rounded-lg border">
          {list.map((p) => (
            <PlayerRow key={`${p.id}:${p.rank}:${p.verificationStatus}`} p={p} onSaved={search} />
          ))}
        </ul>
      )}
      </>}
    </section>
  );
}

function PlayerRow({ p, onSaved }: { p: Found; onSaved: () => void }) {
  const en = useLocale() === "en";
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const t = useTranslations("mod");
  const [tags, setTags] = useState<string[]>(p.tags);
  const [rank, setRank] = useState(p.rank);
  const [ban, setBan] = useState(day(p.bannedUntil));
  const [pending, start] = useTransition();
  const toggle = (tag: string) => setTags((x) => (x.includes(tag) ? x.filter((y) => y !== tag) : [...x, tag]));

  const save = () =>
    start(async () => {
      await updatePlayerAction(p.id, { tags, rank, bannedUntil: ban || null });
      toast.success(t("saved"));
      onSaved();
    });

  return (
    <li className="bg-card/25 flex flex-col gap-3 px-3 py-3 @3xl/main:flex-row @3xl/main:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <Image src={rankImg(rank as RankSlug)} alt="" width={28} height={28} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{p.nickname || p.name || p.mosklubId}</p>
          <p className="text-muted-foreground text-xs">{p.mosklubId} · {p.verificationStatus}</p>
          <p className="text-muted-foreground truncate text-xs tabular-nums">
            {p.mrId ?? "—"}
            {p.rankSource === "manual" ? ` · ${t("manualRank")}` : ""}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {BADGES.map((tag) => (
          <label key={tag} className="flex min-h-11 items-center gap-1.5 text-sm">
            <Checkbox checked={tags.includes(tag)} onCheckedChange={() => toggle(tag)} /> {badgeLabel(tag)}
          </label>
        ))}
        <select
          aria-label={t("rankLabel")}
          value={rank}
          onChange={(e) => setRank(e.target.value)}
          className="border-input bg-muted h-11 rounded-md border px-2 text-sm"
        >
          {RANKS.map((r) => (
            <option key={r.slug} value={r.slug}>
              {r.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm">
          {t("banUntil")}
          <input type="date" value={ban} onChange={(e) => setBan(e.target.value)} className="border-input bg-muted h-11 rounded-md border px-2 text-sm" />
        </label>
        {ban ? (
          <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setBan("")}>
            {t("unban")}
          </Button>
        ) : null}
        <Button size="sm" className="min-h-11" disabled={pending} onClick={save}>
          {t("save")}
        </Button>
        {p.role === "PLAYER" && !p.isBot && ["APPROVED","REJECTED"].includes(p.verificationStatus) && (
          <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
            <AlertDialogTrigger asChild><Button variant="outline" disabled={pending}>{en ? "Send for verification again" : "Reenviar para verificação"}</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{en ? "Reopen account verification?" : "Reabrir a verificação desta conta?"}</AlertDialogTitle>
                <AlertDialogDescription>
                  {p.nickname || p.name} · {p.mosklubId}. {en ? "This clears the official game name, game ID and rank entered by staff. Login, Discord, nickname, photos, points, history and penalties are preserved. The player must be verified again before queueing. Unavailable while queued or in a match. The reason and previous data are recorded for audit." : "Limpa nome oficial, ID do jogo e rank cadastrados pela staff. Preserva login, Discord, apelido, fotos, pontos, histórico e punições. A pessoa deverá ser verificada novamente antes de puxar fila. Não é permitido enquanto estiver na fila ou em partida. O motivo e os dados anteriores ficam registrados para auditoria."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <label className="flex flex-col gap-2 text-sm">{en ? "Reason (required)" : "Motivo (obrigatório)"}
                <textarea className="border-input bg-background min-h-24 rounded-md border p-2" minLength={5} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} disabled={pending}/>
              </label>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pending}>{en ? "Cancel" : "Cancelar"}</AlertDialogCancel>
                <AlertDialogAction disabled={pending || reason.trim().length < 5} onClick={e=>{
                  e.preventDefault();
                  start(async()=>{
                    const error = await reverifyPlayer(p.id,reason);
                    if(error) { toast.error(error === "busy" ? (en ? "Player must leave the queue or finish the match first." : "O jogador precisa sair da fila ou terminar a partida primeiro.") : error === "already_pending" ? (en ? "This account is already awaiting verification." : "Esta conta já está aguardando verificação.") : (en ? "Could not reopen verification. Check the connection and try again." : "Não foi possível reabrir a verificação. Confira a conexão e tente novamente.")); return; }
                    toast.success(en ? "Account sent for verification again." : "Conta reenviada para verificação.");
                    setResetOpen(false); setReason(""); onSaved(); router.refresh();
                  });
                }}>{pending ? "…" : (en ? "Confirm reopening" : "Confirmar reabertura")}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </li>
  );
}
