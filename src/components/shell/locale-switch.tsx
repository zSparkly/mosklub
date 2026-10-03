"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LABEL: Record<AppLocale, string> = { "pt-BR": "PT", en: "EN" };

export function LocaleSwitch({ className }: { className?: string }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();

  return (
    <div role="group" aria-label={t("language")} className={cn("inline-flex h-9 items-center gap-0.5 rounded-card border border-line-strong p-1", className)}>
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === locale}
          onClick={() => router.replace({ pathname, params } as never, { locale: l })}
          className={cn(
            "h-full rounded-[calc(var(--radius-card)-4px)] px-2.5 text-xs font-semibold transition-colors",
            l === locale ? "bg-white/10 text-white" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {LABEL[l]}
        </button>
      ))}
    </div>
  );
}
