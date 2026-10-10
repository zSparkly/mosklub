"use client";

import { Bell, Volume2, VolumeX } from "lucide-react";
import { primeSocialAudio, playSocialAudio } from "@/lib/desktop-notifications";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLive, pushNotice } from "@/lib/live/store";
import { Link } from "@/i18n/navigation";

export function NoticeBell() {
  const t = useTranslations("dashboard.bell");
  const notices = useLive((d) => d.notices);
  const [seenAt, setSeenAt] = useState(0);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => { setMuted(localStorage.getItem("mosklub-social-muted") === "true"); }, []);
  const unread = notices.filter((notice) => notice.at > seenAt).length;

  useEffect(() => {
    if (open) setSeenAt(Date.now());
  }, [open, notices]);

  useEffect(() => {
    let disposed = false;
    let loading = false;
    const known = new Set<string>();
    async function poll() {
      if (loading || document.visibilityState === "hidden") return;
      loading = true;
      try {
        const response = await fetch("/api/friends/requests", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as { incoming?: { friendshipId: string }[] };
        if (disposed) return;
        for (const request of data.incoming ?? []) {
          if (!known.has(request.friendshipId)) {
            known.add(request.friendshipId);
            pushNotice("friendRequest", "/app/friends", `friend-${request.friendshipId}`);
          }
        }
      } catch { /* Retry on the next poll. */ } finally { loading = false; }
    }
    void poll();
    const interval = window.setInterval(() => void poll(), 5000);
    const refresh = () => void poll();
    window.addEventListener("focus", refresh);
    window.addEventListener("friends-updated", refresh);
    return () => { disposed = true; clearInterval(interval); window.removeEventListener("focus", refresh); window.removeEventListener("friends-updated", refresh); };
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t("title")}
        className={`relative grid size-9 place-items-center rounded-md transition-colors hover:bg-white/5 ${unread ? "bg-primary/15 text-primary ring-1 ring-primary/60" : "text-muted-foreground hover:text-foreground"}`}
      >
        <Bell className="size-[18px]" strokeWidth={1.75} />
        {unread > 0 ? (
          <span className="bg-primary absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-border/60 flex items-center justify-between border-b px-4 py-3 text-sm font-semibold">
          {t("title")}
          <button type="button" aria-label={t(muted ? "enableSound" : "muteSound")} aria-pressed={!muted} onClick={() => {
            const next = !muted; setMuted(next); localStorage.setItem("mosklub-social-muted", String(next));
            if (!next) { primeSocialAudio(); window.setTimeout(playSocialAudio, 100); }
          }} className="rounded p-2 hover:bg-primary/15">
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </div>
        <ul className="max-h-80 overflow-y-auto">
          {notices.length === 0 ? (
            <li className="text-muted-foreground px-4 py-6 text-center text-sm">{t("empty")}</li>
          ) : (
            [...notices].reverse().map((n) => (
              <li key={n.id} className="border-border/40 border-b px-4 py-3 text-sm last:border-0">
                {n.href ? <Link href={n.href} onClick={() => setOpen(false)} className="block hover:text-primary">{t(n.key as "cooldown")}</Link> : t(n.key as "cooldown")}
              </li>
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
