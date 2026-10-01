"use client";

import { useTranslations } from "next-intl";

import { LeaderboardTable } from "@/components/match/leaderboard-table";
import { useDemo } from "@/stores/demo-store";

export default function LeaderboardPage() {
  const t = useTranslations("leaderboard");
  const s = useDemo((d) => d.s);
  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="mk-page-title">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
      </div>
      <LeaderboardTable s={s} />
    </div>
  );
}
