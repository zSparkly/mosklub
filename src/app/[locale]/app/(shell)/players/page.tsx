import { PlayersView } from "@/components/match/players-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { currentSeason, playersList } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const me = (await getMe())!;
  const season = await currentSeason(db);
  const friendships = await db.friendship.findMany({
    where: { OR: [{ userAId: me.id }, { userBId: me.id }] },
    select: { userAId: true, userBId: true, status: true, requestedById: true },
  });
  const relationships = Object.fromEntries(friendships.map((f) => [
    f.userAId === me.id ? f.userBId : f.userAId,
    f.status === "ACCEPTED" ? "FRIENDS" : f.requestedById === me.id ? "OUTGOING" : "INCOMING",
  ])) as Record<string, "FRIENDS" | "OUTGOING" | "INCOMING">;
  return <PlayersView rows={await playersList(db, season.id)} meId={me.id} relationships={relationships} />;
}
