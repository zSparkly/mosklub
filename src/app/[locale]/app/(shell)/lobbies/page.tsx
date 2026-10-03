import { LobbiesView } from "@/components/match/lobbies-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { recentMatches } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function LobbiesPage() {
  const me = (await getMe())!;
  const { matches, players } = await recentMatches(db, 200, me.id);
  return <LobbiesView matches={matches} players={players} meId={me.id} />;
}
