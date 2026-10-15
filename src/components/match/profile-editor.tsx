"use client";
import {useState,type ReactNode} from "react";
import {useRouter} from "@/i18n/navigation";
import {useLocale} from "next-intl";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {PROFILE_HEROES as HEROES,lordImg} from "@/lib/profile-heroes";
import {prepareProfileImage} from "@/lib/profile-image";
export function ProfileEditor({nickname,favorites,avatar,banner,mode,children,className}:{nickname:string;favorites:string[];avatar:string|null;banner:string|null;mode:"nickname"|"avatar"|"banner"|"heroes";children:ReactNode;className?:string}) {
  const en = useLocale() === "en";
  const txt = (pt:string,english:string) => en ? english : pt;
  const router = useRouter();
  const [open,setOpen] = useState(false);
  const [heroesOpen,setHeroesOpen] = useState(false);
  const [nick,setNick] = useState(nickname);
  const [selected,setSelected] = useState(favorites);
  const [images,setImages] = useState<{avatar?:string|null;banner?:string|null}>({});
  const [search,setSearch] = useState("");
  const [saving,setSaving] = useState(false);
  const [reading,setReading] = useState(false);
  const [error,setError] = useState("");
  function begin() { setNick(nickname);setSelected(favorites);setImages({});setError("");setSearch("");if(mode==="heroes")setHeroesOpen(true);else setOpen(true); }
  async function upload(file:File|undefined,kind:"avatar"|"banner") {
    if (!file) return;
    setReading(true);setError("");
    try {
      const value = await prepareProfileImage(file,kind);
      setImages(current=>({...current,[kind]:value}));setError("");
    } catch (failure) {setError(failure instanceof Error && failure.message==="large"?txt("Escolha uma imagem de até 25 MB.","Choose an image up to 25 MB."):txt("Não foi possível converter esta imagem. Tente PNG, JPG, WebP, GIF ou AVIF com até 40 megapixels.","Could not convert this image. Try PNG, JPG, WebP, GIF or AVIF up to 40 megapixels."));}
    finally {setReading(false);}
  }
  async function save() {
    if (mode==="heroes" && selected.length > 3 || mode==="nickname" && (nick.trim().length < 2 || nick.trim().length > 24)) return;
    setSaving(true);setError("");
    try {
      const body=mode==="nickname"?{nickname:nick.trim()}:mode==="heroes"?{favoriteHeroes:selected}:images;
      const response=await fetch("/api/profile/customization",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if (!response.ok) throw new Error(response.status===401?"session":"save");
      toast.success(txt("Perfil atualizado!","Profile updated!"));setOpen(false);setHeroesOpen(false);router.refresh();
    } catch (failure) {setError(failure instanceof Error && failure.message==="session"?txt("Sua sessão expirou. Entre novamente para salvar.","Your session expired. Sign in again to save."):txt("Não foi possível salvar esta alteração. Tente novamente; se persistir, atualize a página.","Could not save this change. Try again; if it persists, refresh the page."));}
    finally {setSaving(false);}
  }
  const input="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";
  const button="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent disabled:opacity-50";
  return <>
    <button type="button" onClick={begin} className={className} aria-label={mode==="nickname"?txt("Alterar apelido","Edit nickname"):mode==="avatar"?txt("Alterar foto","Edit photo"):mode==="banner"?txt("Alterar banner","Edit banner"):txt("Editar heróis favoritos","Edit favorite heroes")}>{children}</button>
    <Dialog open={open} onOpenChange={value=>{if(!saving&&!reading)setOpen(value);}}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{txt("Seu perfil, do seu jeito","Make your profile yours")}</DialogTitle><DialogDescription>{txt("Altere seu apelido, foto, banner e heróis favoritos quando quiser. O nome oficial do jogo não será alterado.","Change your nickname, photo, banner and favorite heroes anytime. Your official game name stays unchanged.")}</DialogDescription></DialogHeader>
        <fieldset disabled={saving||reading} className="space-y-4">
          {mode==="nickname"&&<label className="block space-y-2"><span>{txt("Apelido no site","Site nickname")}</span><input className={input} value={nick} onChange={event=>setNick(event.target.value)} minLength={2} maxLength={24} autoComplete="nickname"/><span className="text-xs text-muted-foreground">{txt("De 2 a 24 caracteres.","2–24 characters.")}</span></label>}
          {(["avatar","banner"] as const).filter(kind=>kind===mode).map(kind=> {
            const preview=images[kind]===undefined?(kind==="avatar"?avatar:banner):images[kind];
            return <div key={kind} className="space-y-2"><label className="block space-y-2"><span>{kind==="avatar"?txt("Foto de perfil","Profile photo"):txt("Banner","Banner")}</span>{preview && <img src={preview} alt={kind} className={kind==="avatar"?"size-24 rounded-xl object-cover":"aspect-[7/2] w-full rounded-xl object-cover object-center"}/>}<input className={input} type="file" accept="image/*" onChange={event=>void upload(event.target.files?.[0],kind)}/></label><button className={button} type="button" onClick={()=>setImages(current=>({...current,[kind]:null}))}>{txt("Remover imagem","Remove image")}</button></div>;
          })}
          {(mode==="avatar"||mode==="banner")&&<p role="status" className="text-xs text-muted-foreground">{reading?txt("Convertendo e comprimindo imagem…","Converting and compressing image…"):txt("Imagens de até 25 MB são convertidas e comprimidas automaticamente. Foto quadrada; banner panorâmico (7:2). Formatos precisam ser compatíveis com seu navegador.","Images up to 25 MB are automatically converted and compressed. Square photo; panoramic banner (7:2). Formats must be supported by your browser.")}</p>}
        </fieldset>
        {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={button} disabled={saving||reading} onClick={()=>setOpen(false)}>{txt("Cancelar","Cancel")}</button><button type="button" disabled={saving||reading||(mode==="nickname"?nick.trim().length<2:images[mode as "avatar"|"banner"]===undefined)} onClick={()=>void save()} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{saving?txt("Salvando…","Saving…"):txt("Salvar","Save")}</button></div>
      </DialogContent>
    </Dialog>
    <Dialog open={heroesOpen} onOpenChange={value=>{if(!saving)setHeroesOpen(value);}}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-2xl">
        <DialogHeader><DialogTitle>{txt("Heróis favoritos","Favorite heroes")}</DialogTitle><DialogDescription>{txt("Clique nos ícones para selecionar ou desmarcar. Escolha até 3 heróis; você também pode deixar vazio.","Click icons to select or deselect. Choose up to 3 heroes; you can also leave it empty.")}</DialogDescription></DialogHeader>
        <input className={input} aria-label={txt("Buscar herói","Search heroes")} placeholder={txt("Buscar herói…","Search heroes…")} value={search} onChange={event=>setSearch(event.target.value)}/>
        <div className="grid min-h-0 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5">{HEROES.filter(h=>h.name.toLowerCase().includes(search.toLowerCase())).map(hero=><button type="button" key={hero.slug} disabled={saving||(!selected.includes(hero.slug)&&selected.length>=3)} aria-pressed={selected.includes(hero.slug)} onClick={()=>setSelected(current=>current.includes(hero.slug)?current.filter(h=>h!==hero.slug):current.length<3?[...current,hero.slug]:current)} className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-xs disabled:opacity-50 ${selected.includes(hero.slug)?"border-primary bg-primary/15":"border-border hover:border-primary/50"}`}><img loading="lazy" src={lordImg(hero.slug)} alt="" className="size-16 object-contain"/><span>{hero.name}</span>{selected.includes(hero.slug)&&<span className="text-primary">✓</span>}</button>)}</div>
        {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex items-center justify-between gap-2"><span className="text-sm">{selected.length} / {txt("máximo 3","maximum 3")}</span><button type="button" disabled={saving} onClick={()=>setHeroesOpen(false)}>{txt("Cancelar","Cancel")}</button><button type="button" disabled={saving||selected.length>3} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50" onClick={()=>void save()}>{saving?txt("Salvando…","Saving…"):txt("Salvar heróis","Save heroes")}</button></div>
        <a className="text-xs text-muted-foreground underline" href="https://rivalskins.com/assets/lord-icons/" target="_blank" rel="noreferrer">{txt("Ícones Lord: Rivalskins · imagens Marvel / NetEase","Lord icons: Rivalskins · images Marvel / NetEase")}</a>
      </DialogContent>
    </Dialog>
  </>;
}
