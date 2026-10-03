import { PlayersView } from "@/components/match/players-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { currentSeason, playersList } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const me = (await getMe())!;
  const season = await currentSeason(db);
  return <PlayersView rows={await playersList(db, season.id)} meId={me.id} />;
}
