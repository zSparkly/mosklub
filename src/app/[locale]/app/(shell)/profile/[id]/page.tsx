import { notFound } from "next/navigation";

import { ProfileView } from "@/components/match/profile-view";
import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { currentSeason, playerPage } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = (await getMe())!;
  const pid = id === "me" ? me.id : decodeURIComponent(id);
  const season = await currentSeason(db);
  const data = await playerPage(db, pid, season.id);
  if (!data) notFound();
  return <ProfileView data={data} isMe={pid === me.id} />;
}
