import { HomeView } from "@/components/match/home-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import {
  currentSeason,
  homeStats,
  leaderboard,
  recentFor,
} from "@/lib/db/queries";

export const dynamic =
  "force-dynamic";

export default async function DashboardHome() {
  const me =
    (await getMe())!;

  const season =
    await currentSeason(db);

  const [
    rows,
    recent,
    stats,
  ] = await Promise.all([
    leaderboard(
      db,
      season.id,
    ),

    recentFor(
      db,
      me.id,
      6,
    ),

    homeStats(
      db,
      me.id,
      season.id,
    ),
  ]);

  return (
    <HomeView
      meId={me.id}
      rows={rows}
      recent={recent}
      stats={stats}
    />
  );
}