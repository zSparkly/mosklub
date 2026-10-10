import {db} from "@/lib/db/client";
import {getMe} from "@/lib/db/me";
import {BADGES} from "@/lib/game/badges";
import { requestJson } from "@/lib/request-json";
export async function POST(req:Request) {
  const origin = req.headers.get("origin");
  try {if (!origin || new URL(origin).host !== req.headers.get("host")) return Response.json({error:"origin"},{status:403});}
  catch {return Response.json({error:"origin"},{status:403});}
  const me = await getMe();
  if (!me) return Response.json({error:"unauthorized"},{status:401});
  const body = await requestJson(req);
  const selected=body?.selectedTag;
  if (selected !== null && !BADGES.includes(selected)) return Response.json({error:"invalid_badge"},{status:400});
  // Ownership is checked in the UPDATE itself, so a concurrent moderation revocation cannot be bypassed.
  const result=await db.player.updateMany({where:{id:me.id,...(selected===null?{}:{tags:{has:selected}})},data:{selectedTag:selected}});
  if (!result.count) return Response.json({error:"badge_not_owned"},{status:403});
  return Response.json({ok:true});
}
