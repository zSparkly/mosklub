import { getMe } from "@/lib/db/me";
import { db } from "@/lib/db/client";
import { validRoles } from "@/lib/game/player-roles";
import { requestJson } from "@/lib/request-json";
export async function POST(req: Request) {
  const me = await getMe();
  if (!me) return Response.json({error:"unauthorized"}, {status:401});
  const body = await requestJson(req);
  if (!validRoles(body?.roles)) return Response.json({error:"invalid_roles"}, {status:400});
  await db.player.update({where:{id:me.id},data:{playRoles:body.roles,playRole:body.roles[0]}});
  return Response.json({ok:true});
}
