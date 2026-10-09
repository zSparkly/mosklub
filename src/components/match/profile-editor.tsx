"use client";
import {useState,type ReactNode} from "react";
import {useRouter} from "@/i18n/navigation";
import {useLocale} from "next-intl";
import {toast} from "sonner";
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {PROFILE_HEROES as HEROES,lordImg} from "@/lib/profile-heroes";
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
    if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 2*1024*1024) {setError(txt("Use PNG, JPG ou WebP de até 2 MB.","Use PNG, JPG or WebP up to 2 MB."));return;}
    setReading(true);
    try {
      const value = await new Promise<string>((resolve,reject) => {const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);});
      setImages(current=>({...current,[kind]:value}));setError("");
    } catch {setError(txt("Não foi possível ler a imagem.","Could not read this image."));}
    finally {setReading(false);}
  }
  async function save() {
    if (mode==="heroes" && selected.length < 3 || mode==="nickname" && nick.trim().length < 2) return;
    setSaving(true);setError("");
    try {
      const body=mode==="nickname"?{nickname:nick.trim()}:mode==="heroes"?{favoriteHeroes:selected}:images;
      const response=await fetch("/api/profile/customization",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      if (!response.ok) throw new Error();
      toast.success(txt("Perfil atualizado!","Profile updated!"));setOpen(false);setHeroesOpen(false);router.refresh();
    } catch {setError(txt("Não foi possível salvar. Confira as imagens e tente novamente.","Could not save. Check your images and try again."));}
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
            return <div key={kind} className="space-y-2"><label className="block space-y-2"><span>{kind==="avatar"?txt("Foto de perfil","Profile photo"):txt("Banner","Banner")}</span>{preview && <img src={preview} alt={kind} className={kind==="avatar"?"size-24 rounded-xl object-cover":"h-32 w-full rounded-xl object-cover"}/>}<input className={input} type="file" accept="image/png,image/jpeg,image/webp" onChange={event=>void upload(event.target.files?.[0],kind)}/></label><button className={button} type="button" onClick={()=>setImages(current=>({...current,[kind]:null}))}>{txt("Remover imagem","Remove image")}</button></div>;
          })}
          <p className="text-xs text-muted-foreground">{txt("PNG, JPG ou WebP, até 2 MB por imagem. Foto quadrada; banner panorâmico (7:2).","PNG, JPG or WebP, up to 2 MB per image. Square photo; panoramic banner (7:2).")}</p>
        </fieldset>
        {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" className={button} disabled={saving||reading} onClick={()=>setOpen(false)}>{txt("Cancelar","Cancel")}</button><button type="button" disabled={saving||reading||(mode==="nickname"?nick.trim().length<2:images[mode as "avatar"|"banner"]===undefined)} onClick={()=>void save()} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{saving?txt("Salvando…","Saving…"):txt("Salvar","Save")}</button></div>
      </DialogContent>
    </Dialog>
    <Dialog open={heroesOpen} onOpenChange={value=>{if(!saving)setHeroesOpen(value);}}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-2xl">
        <DialogHeader><DialogTitle>{txt("Heróis favoritos","Favorite heroes")}</DialogTitle><DialogDescription>{txt("Clique nos ícones para selecionar ou desmarcar. Escolha pelo menos 3 heróis.","Click icons to select or deselect. Choose at least 3 heroes.")}</DialogDescription></DialogHeader>
        <input className={input} aria-label={txt("Buscar herói","Search heroes")} placeholder={txt("Buscar herói…","Search heroes…")} value={search} onChange={event=>setSearch(event.target.value)}/>
        <div className="grid min-h-0 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5">{HEROES.filter(h=>h.name.toLowerCase().includes(search.toLowerCase())).map(hero=><button type="button" key={hero.slug} aria-pressed={selected.includes(hero.slug)} onClick={()=>setSelected(current=>current.includes(hero.slug)?current.filter(h=>h!==hero.slug):[...current,hero.slug])} className={`flex flex-col items-center gap-1 rounded-xl border-2 p-2 text-xs ${selected.includes(hero.slug)?"border-primary bg-primary/15":"border-border hover:border-primary/50"}`}><img loading="lazy" src={lordImg(hero.slug)} alt="" className="size-16 object-contain"/><span>{hero.name}</span>{selected.includes(hero.slug)&&<span className="text-primary">✓</span>}</button>)}</div>
        {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex items-center justify-between gap-2"><span className="text-sm">{selected.length} / {txt("mínimo 3","at least 3")}</span><button type="button" disabled={saving} onClick={()=>setHeroesOpen(false)}>{txt("Cancelar","Cancel")}</button><button type="button" disabled={saving||selected.length<3} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50" onClick={()=>void save()}>{saving?txt("Salvando…","Saving…"):txt("Salvar heróis","Save heroes")}</button></div>
        <a className="text-xs text-muted-foreground underline" href="https://rivalskins.com/assets/lord-icons/" target="_blank" rel="noreferrer">{txt("Ícones Lord: Rivalskins · imagens Marvel / NetEase","Lord icons: Rivalskins · images Marvel / NetEase")}</a>
      </DialogContent>
    </Dialog>
  </>;
}
