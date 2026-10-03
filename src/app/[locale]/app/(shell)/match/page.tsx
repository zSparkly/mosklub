import { MatchView } from "@/components/match/match-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { matchPage } from "@/lib/db/queries";
import { viewFor } from "@/lib/game/view";

export const dynamic = "force-dynamic";

export default async function MatchPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  if (!id) return <MatchView />;
  const me = (await getMe())!;
  const data = await matchPage(db, id);
  if (!data) return <MatchView fixed={undefined} meId={me.id} />;
  return <MatchView fixed={{ ...data, match: viewFor(data.match, me.id) }} meId={me.id} />;
}
