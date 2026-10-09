"use client";
import {useState} from "react";
import {useLocale} from "next-intl";
import {useRouter} from "@/i18n/navigation";
import {Award,Check} from "lucide-react";
import {toast} from "sonner";
import type {Tag} from "@/lib/game/types";
import {badgeLabel} from "@/lib/game/badges";
import {TagBadge} from "./tag-badge";

export function ProfileBadges({tags,selected,isMe}:{tags:Tag[];selected:Tag|null;isMe:boolean}) {
  const en=useLocale()==="en";
  const txt=(pt:string,english:string)=>en?english:pt;
  const router=useRouter();
  const [saving,setSaving]=useState(false);
  async function choose(selectedTag:Tag|null) {
    setSaving(true);
    try {
      const response=await fetch("/api/profile/badge",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({selectedTag})});
      if (!response.ok) throw new Error();
      toast.success(txt("Insígnia de partida atualizada.","Match badge updated."));router.refresh();
    } catch {toast.error(txt("Não foi possível selecionar essa insígnia. Confira se ela ainda pertence à sua conta.","Could not select this badge. Check that your account still owns it."));router.refresh();}
    finally {setSaving(false);}
  }
  return <section className="rounded-xl border border-border bg-card/35 p-4 md:p-6">
    <h2 className="mk-section-title flex items-center gap-2"><Award className="size-5 text-primary"/>{txt("Insígnias","Badges")}</h2>
    <p className="mt-2 text-sm text-muted-foreground">{isMe?txt("Concedidas pela moderação. Escolha uma para exibir ao lado do seu nome nas partidas.","Granted by moderators. Choose one to display beside your name in matches."):txt("Conquistas e insígnias concedidas pela moderação.","Achievements and badges granted by moderators.")}</p>
    {!tags.length?<p className="mt-4 text-sm text-muted-foreground">{txt("Nenhuma insígnia concedida ainda.","No badges granted yet.")}</p>:<div className="mt-4 flex flex-wrap gap-3">{tags.map(tag=><button key={tag} type="button" disabled={!isMe||saving} aria-pressed={selected===tag} aria-label={`${badgeLabel(tag)}${selected===tag?txt(" — em exibição"," — displayed"):""}`} onClick={()=>void choose(tag)} className={`flex min-w-28 flex-col items-center gap-2 rounded-xl border p-4 disabled:cursor-default ${selected===tag?"border-primary bg-primary/10":"border-border bg-background/40"}`}><Award className={`size-8 ${tag==="BETA_TESTER"?"text-amber-300":tag==="PRO"?"text-primary":"text-foreground"}`}/><TagBadge tag={tag} className="text-xs"/>{selected===tag&&<span className="flex items-center gap-1 text-xs text-primary"><Check className="size-3"/>{txt("Em exibição","Displayed")}</span>}</button>)}</div>}
    {isMe&&selected&&<button type="button" disabled={saving} onClick={()=>void choose(null)} className="mt-4 text-sm text-muted-foreground underline">{txt("Não exibir insígnia nas partidas","Hide badge in matches")}</button>}
    <p className="mt-4 text-xs text-muted-foreground">{txt("NOVATO não é uma insígnia: aparece automaticamente durante a MD10.","NOVATO is not a collectible badge: it appears automatically during MD10.")}</p>
  </section>;
}
