import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";
import { COMMUNITY_EVENT } from "@/lib/community-event";

export async function POST(req: Request) {
  try {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host")) return Response.json({error:"origin"}, {status:403});
  } catch { return Response.json({error:"origin"}, {status:403}); }
  const me = await getMe();
  if (!me) return Response.json({error:"unauthorized"}, {status:401});
  // Idempotent and account-scoped: the browser cannot choose a different recipient/event.
  await db.player.updateMany({
    where: {id:me.id, NOT:{dismissedAnnouncements:{has:COMMUNITY_EVENT.id}}},
    data: {dismissedAnnouncements:{push:COMMUNITY_EVENT.id}},
  });
  return Response.json({ok:true});
}
