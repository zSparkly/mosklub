import { db } from "@/lib/db/client";
import { auth } from "@clerk/nextjs/server";
import { createHash } from "node:crypto";

export async function GET(_req: Request, {params}: {params: Promise<{id:string;kind:string}>}) {
  if (!(await auth()).userId) return new Response(null,{status:401});
  const {id,kind} = await params;
  if (kind !== "avatar" && kind !== "banner") return new Response(null,{status:404});
  const media = await db.profileMedia.findUnique({where:{playerId:id},select:{avatar:kind === "avatar",banner:kind === "banner"}});
  const bytes = media?.[kind];
  if (!bytes) return new Response(null,{status:404});
  const etag = `"${createHash("sha256").update(bytes).digest("hex")}"`;
  // Versioned URLs change with every upload. Keep a short private browser cache to
  // avoid re-authenticating/refetching the same photo on every profile navigation.
  const versioned = /^\d+$/.test(new URL(_req.url).searchParams.get("v") ?? "");
  const headers = {"Content-Type":"image/webp","Cache-Control":versioned ? "private, max-age=300, must-revalidate" : "private, no-cache","ETag":etag,"X-Content-Type-Options":"nosniff","Vary":"Cookie"};
  if (_req.headers.get("if-none-match") === etag) return new Response(null, {status:304, headers});
  return new Response(new Uint8Array(bytes), {headers});
}
