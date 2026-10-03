import { auth } from "@clerk/nextjs/server";
import { isValidMrId } from "@/lib/game/lookup";
import { lookupPlayer } from "@/lib/mr-api";

export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const id = (new URL(req.url).searchParams.get("id") ?? "").trim();
  if (!isValidMrId(id)) return Response.json({ error: "invalid_id" }, { status: 400 });
  const found = await lookupPlayer(id);
  return found ? Response.json(found) : Response.json({ error: "lookup_unavailable" }, { status: 503 });
}
