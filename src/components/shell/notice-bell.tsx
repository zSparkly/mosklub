"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDemo } from "@/stores/demo-store";

export function NoticeBell() {
  const t = useTranslations("dashboard.bell");
  const notices = useDemo((d) => d.s.notices);
  const [seen, setSeen] = useState(notices.length);
  const [open, setOpen] = useState(false);
  const unread = Math.max(0, notices.length - seen);

  useEffect(() => {
    if (open) setSeen(notices.length);
  }, [open, notices.length]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t("title")}
        className="text-muted-foreground hover:text-foreground relative grid size-9 place-items-center rounded-md transition-colors hover:bg-white/5"
      >
        <Bell className="size-[18px]" strokeWidth={1.75} />
        {unread > 0 ? (
          <span className="bg-primary absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-border/60 border-b px-4 py-3 text-sm font-semibold">{t("title")}</div>
        <ul className="max-h-80 overflow-y-auto">
          {notices.length === 0 ? (
            <li className="text-muted-foreground px-4 py-6 text-center text-sm">{t("empty")}</li>
          ) : (
            [...notices].reverse().map((n) => (
              <li key={n.id} className="border-border/40 border-b px-4 py-3 text-sm last:border-0">
                {t(n.key as "cooldown")}
              </li>
            ))
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
