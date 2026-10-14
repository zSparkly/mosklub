import { getTranslations } from "next-intl/server";

import { LeaderboardTable } from "@/components/match/leaderboard-table";
import { SeasonCountdown } from "@/components/match/season-countdown";
import { SEASON_ENDS } from "@/lib/game/season-schedule";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { closedSeasons, currentSeason, leaderboard } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const t = await getTranslations("leaderboard");
  const me = (await getMe())!;
  const season = await currentSeason(db);
  const [live, closed] = await Promise.all([leaderboard(db, season.id), closedSeasons(db)]);
  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-6">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="mk-page-title">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl text-sm">{t("subtitle")}</p>
      </div>
      {SEASON_ENDS[season.id] && <SeasonCountdown name={season.name} endsAt={SEASON_ENDS[season.id]} serverNow={Date.now()} />}
      <LeaderboardTable live={live} seasonName={season.name} closed={closed} meId={me.id} />
    </div>
  );
}
