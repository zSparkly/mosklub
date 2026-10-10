"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function ProfileBio({bio,isMe}:{bio:string|null;isMe:boolean}) {
  const en = useLocale() === "en";
  const txt = (pt:string,english:string) => en ? english : pt;
  const router = useRouter();
  const [open,setOpen] = useState(false);
  const [value,setValue] = useState(bio ?? "");
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  async function save() {
    setSaving(true);setError("");
    try {
      const response = await fetch("/api/profile/customization",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bio:value})});
      if (!response.ok) throw new Error("save");
      setOpen(false);router.refresh();toast.success(txt("Bio atualizada!","Bio updated!"));
    } catch {setError(txt("Não foi possível salvar. Tente novamente.","Could not save. Please try again."));}
    finally {setSaving(false);}
  }
  return <section className="rounded-lg border border-border/70 bg-card/35 p-4 md:p-6">
    <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">Bio</h2>
      {isMe && <Button variant="outline" size="sm" onClick={()=>{setValue(bio ?? "");setError("");setOpen(true);}}>{bio?txt("Editar bio","Edit bio"):txt("Adicionar bio","Add bio")}</Button>}
    </div>
    <p className="mt-3 whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{bio || txt("Nenhuma bio adicionada ainda.","No bio added yet.")}</p>
    <Dialog open={open} onOpenChange={next=>{if(!saving)setOpen(next);}}><DialogContent>
      <DialogHeader><DialogTitle>{txt("Sua bio","Your bio")}</DialogTitle><DialogDescription>{txt("Conte um pouco sobre você. Sua descrição ficará visível no perfil, com até 500 caracteres.","Tell us about yourself. Your description will be visible on your profile, up to 500 characters.")}</DialogDescription></DialogHeader>
      <label className="space-y-2"><span className="text-sm">{txt("Descrição","Description")}</span><textarea className="min-h-32 w-full resize-y rounded-lg border border-border bg-background p-3 text-sm" value={value} onChange={event=>setValue(event.target.value)} maxLength={500} disabled={saving} /></label>
      <p className="text-right text-xs text-muted-foreground">{value.length}/500</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2"><Button variant="outline" disabled={saving} onClick={()=>setOpen(false)}>{txt("Cancelar","Cancel")}</Button><Button disabled={saving || value.length>500} onClick={()=>void save()}>{saving?txt("Salvando…","Saving…"):txt("Salvar","Save")}</Button></div>
    </DialogContent></Dialog>
  </section>;
}
