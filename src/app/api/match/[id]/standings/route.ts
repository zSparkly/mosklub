import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db/client";
import { leaderboard } from "@/lib/db/queries";
import { BASE_POINTS } from "@/lib/db/ledger";

export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
  if (!(await auth()).userId) return Response.json({error:"unauthorized"},{status:401});
  const {id}=await params;
  const match=await db.match.findUnique({where:{id},select:{seasonId:true,status:true,seats:{select:{playerId:true}}}});
  if (!match || match.status === "READY_CHECK") return Response.json({error:"not_found"},{status:404});
  const [ranked,sums]=await Promise.all([
    leaderboard(db,match.seasonId),
    db.pointTx.groupBy({by:["playerId"],where:{seasonId:match.seasonId,playerId:{in:match.seats.map(s=>s.playerId)}},_sum:{amount:true}}),
  ]);
  const positions=new Map(ranked.map(r=>[r.player.id,r.position]));
  const points=new Map(sums.map(s=>[s.playerId,BASE_POINTS+(s._sum.amount??0)]));
  return Response.json(Object.fromEntries(match.seats.map(s=>[s.playerId,{points:points.get(s.playerId)??BASE_POINTS,position:positions.get(s.playerId)??null}])),{headers:{"Cache-Control":"private, no-store"}});
}
