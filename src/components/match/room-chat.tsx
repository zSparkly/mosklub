"use client";

import { BadgeCheck, CheckCheck, Send, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mapInfo } from "@/lib/game-data";
import { sendChat, USER_ID } from "@/lib/sim/engine";
import type { DemoState, Match } from "@/lib/sim/types";
import { cn } from "@/lib/utils";
import { useDemo } from "@/stores/demo-store";

const ACTIVE = new Set(["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"]);

export function RoomChat({ s, m }: { s: DemoState; m: Match }) {
  const t = useTranslations("room");
  const b = useTranslations("bots");
  const locale = useLocale();
  const act = useDemo((d) => d.act);
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const canSend = ACTIVE.has(m.status);
  const host = m.hostId ? s.players[m.hostId] : null;
  const map = m.selectedMap ? mapInfo(m.selectedMap) : null;

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [m.chat.length]);

  function send() {
    if (!draft.trim()) return;
    act((st, now) => sendChat(st, now, draft));
    setDraft("");
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="mk-chat-room bg-(--dash-s1) border-border/70 flex h-full min-h-[520px] flex-col overflow-hidden rounded-lg border">
      <div className="border-(--dash-divider) bg-(--dash-s2) flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 flex-1 basis-32 items-center gap-3">
          <div className="relative shrink-0">
            <Avatar className="border-(--dash-divider-strong) bg-(--dash-s3) size-9 border">
              <AvatarFallback className="bg-transparent text-sm font-bold text-white">
                <Users className="text-accent-300 size-5" />
              </AvatarFallback>
            </Avatar>
            <span className={cn("absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-(--dash-s2)", canSend ? "bg-success" : "bg-ink-faint")} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{t("chatTitle")}</p>
            <p className="text-ink-faint text-xs">
              {t("chatSub")}
              {host ? (
                <>
                  {" · "}
                  <span className="text-accent-300">
                    {t("host")}: {host.name}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="border-(--dash-divider) bg-(--dash-s3) text-ink-faint flex items-center gap-2 rounded-full border px-2.5 py-1 text-2xs">
          <span className={cn("size-1.5 rounded-full", canSend ? "bg-success" : "bg-ink-faint")} />
          {t("connected")}
        </div>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        <div className="flex justify-center">
          <span className="border-(--dash-divider) bg-(--dash-s2) text-ink-faint text-2xs rounded-full border px-3 py-1 font-semibold tracking-[.12em] uppercase">
            {t("today")}
          </span>
        </div>
        {map ? (
          <div className="flex justify-center">
            <div className="border-(--dash-divider) bg-(--dash-s2) text-ink-muted inline-flex max-w-xl items-center gap-2 rounded-full border px-3 py-2 text-xs">
              <BadgeCheck className="text-success size-3.5 shrink-0" />
              {t("system", { map: map.name })}
            </div>
          </div>
        ) : null}
        {m.chat.map((msg, i) => {
          const self = msg.authorId === USER_ID;
          const author = s.players[msg.authorId];
          const text = msg.key ? b(msg.key as "gg", msg.params ?? {}) : msg.text;
          return (
            <div key={msg.id} className={cn("flex", self ? "justify-end" : "justify-start", i >= m.chat.length - 3 && "mk-chat-message")}>
              <div
                className={cn(
                  "mk-chat-bubble rounded-card max-w-[78%] border px-3.5 py-2.5",
                  self ? "border-brand-500/50 bg-brand-500/12" : "border-(--dash-divider) bg-(--dash-s2)",
                )}
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="text-ink-faint text-3xs font-semibold tracking-[.12em] uppercase">
                    {self ? t("you") : author?.name ?? "?"}
                    {msg.authorId === m.hostId ? <span className="text-accent-300 ml-1.5">{t("host")}</span> : null}
                  </span>
                  <span className="text-ink-faint text-2xs font-mono">
                    {new Date(msg.at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-ink text-sm leading-5 break-words whitespace-pre-wrap">{text}</p>
                {self ? (
                  <div className="text-ink-faint text-2xs mt-1 flex items-center justify-end gap-1.5">
                    <CheckCheck className="mk-read-receipt text-accent-300 size-3.5" />
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-(--dash-divider) bg-(--dash-s2) shrink-0 border-t p-3">
        <div className="flex items-center gap-3">
          <Input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            disabled={!canSend}
            placeholder={t("compose")}
            maxLength={300}
            className="bg-(--dash-s3) border-(--dash-divider) h-11 min-w-0 flex-1"
          />
          <Button type="button" variant="secondary" onClick={send} disabled={!canSend || !draft.trim()} className="h-11 gap-1.5">
            {t("send")} <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
