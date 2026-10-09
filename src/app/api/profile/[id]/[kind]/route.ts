import { db } from "@/lib/db/client";
import { auth } from "@clerk/nextjs/server";

export async function GET(_req: Request, {params}: {params: Promise<{id:string;kind:string}>}) {
  if (!(await auth()).userId) return new Response(null,{status:401});
  const {id,kind} = await params;
  if (kind !== "avatar" && kind !== "banner") return new Response(null,{status:404});
  const media = await db.profileMedia.findUnique({where:{playerId:id},select:{avatar:kind === "avatar",banner:kind === "banner"}});
  const bytes = media?.[kind];
  if (!bytes) return new Response(null,{status:404});
  return new Response(new Uint8Array(bytes), {headers:{"Content-Type":"image/webp","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
