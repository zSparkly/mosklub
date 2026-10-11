"use client";
import { Link as LinkIcon } from "lucide-react";
import { useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { parseSocialLinks, type SocialLinks } from "@/lib/profile-socials";
const networks = [{key:"twitter",label:"Twitter / X",placeholder:"https://x.com/seuusuario"},{key:"instagram",label:"Instagram",placeholder:"https://instagram.com/seuusuario"},{key:"twitch",label:"Twitch",placeholder:"https://twitch.tv/seucanal"},{key:"website",label:"Link extra",placeholder:"https://linktr.ee/seuusuario"}] as const;
function SocialIcon({kind}:{kind:string}) {
  if(kind==="website")return <LinkIcon className="size-5" aria-hidden />;
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    {kind==="twitter"?<><path d="M4 3h4l12 18h-4L4 3Z"/><path d="m20 3-7 8M4 21l7-8"/></>:kind==="instagram"?<><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7" fill="currentColor"/></>:<><path d="M4 3h17v13l-5 5h-5l-4 3v-3H3V7L4 3Z"/><path d="M10 7v6m6-6v6"/></>}
  </svg>;
}
export function ProfileSocials({value,isMe}:{value:unknown;isMe:boolean}) {
  const en=useLocale()==="en", router=useRouter(), saved=parseSocialLinks(value)??{};
  const [open,setOpen]=useState(false),[links,setLinks]=useState<SocialLinks>(saved),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function save(){
    const normalized=parseSocialLinks(links);
    if(!normalized){setError(en?"Use a valid HTTPS link for each platform.":"Use links HTTPS válidos de cada rede. O link extra pode ser de outro site.");return;}
    setBusy(true);setError("");
    try {const r=await fetch("/api/profile/customization",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({socialLinks:normalized})});if(!r.ok)throw new Error();setOpen(false);router.refresh();toast.success(en?"Links updated!":"Redes sociais atualizadas!");}
    catch{setError(en?"Could not save. Try again.":"Não foi possível salvar. Tente novamente.");}finally{setBusy(false);}
  }
  if(!isMe&&!Object.keys(saved).length)return null;
  return <section className="rounded-lg border border-border/70 bg-card/35 p-4 md:p-6">
    <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">{en?"Social links":"Redes sociais"}</h2>{isMe&&<Button variant="outline" size="sm" onClick={()=>{setLinks(saved);setError("");setOpen(true);}}>{en?"Edit links":"Editar redes"}</Button>}</div>
    <div className="mt-3 flex flex-wrap gap-3">{networks.map(({key,label})=>saved[key]?<a key={key} href={saved[key]} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={label} title={label} className="grid size-11 place-items-center rounded-lg border border-border bg-background/50 transition-colors hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><SocialIcon kind={key}/></a>:null)}</div>
    {!Object.keys(saved).length&&<p className="mt-2 text-sm text-muted-foreground">{en?"Add your social profiles or a link page.":"Adicione suas redes ou uma página com todos os seus links."}</p>}
    <Dialog open={open} onOpenChange={o=>{if(!busy)setOpen(o);}}><DialogContent><DialogHeader><DialogTitle>{en?"Your social links":"Suas redes sociais"}</DialogTitle><DialogDescription>{en?"Links are public. Leave a field empty to remove it.":"Os links ficam públicos. Deixe o campo vazio para remover uma rede."}</DialogDescription></DialogHeader>
      {networks.map(({key,label,placeholder})=><label key={key} className="space-y-1 text-sm"><span>{key==="website"&&en?"Extra link":label}</span><input type="url" className="w-full rounded-lg border border-border bg-background p-3" maxLength={500} value={links[key]??""} placeholder={placeholder} disabled={busy} onChange={e=>setLinks({...links,[key]:e.target.value})}/></label>)}
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>setOpen(false)}>{en?"Cancel":"Cancelar"}</Button><Button disabled={busy} onClick={()=>void save()}>{busy?(en?"Saving…":"Salvando…"):(en?"Save":"Salvar")}</Button></div>
    </DialogContent></Dialog>
  </section>;
}
