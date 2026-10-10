import { getMe } from "@/lib/db/me";
import { db } from "@/lib/db/client";
import { requestJson } from "@/lib/request-json";
export async function POST(req: Request) {
  const me = await getMe();
  if (me?.role !== "OWNER") return Response.json({ error: "not_found" }, { status: 404 });
  try {
    const origin = req.headers.get("origin");
    if (!origin || new URL(origin).host !== req.headers.get("host")) return Response.json({ error: "invalid_origin" }, { status: 403 });
  } catch { return Response.json({ error: "invalid_origin" }, { status: 403 }); }
  const body = await requestJson(req);
  if (typeof body?.playerId !== "string" || body.playerId.length > 100) return Response.json({ error: "invalid" }, { status: 400 });
  // Fixed permission: this endpoint cannot assign OWNER, demote it, or edit self.
  const result = await db.player.updateMany({ where: { id: body.playerId, isBot: false, role: { in: ["PLAYER", "MOD"] }, NOT: { id: me.id } }, data: { role: "ADMIN" } });
  return Response.json({ ok: result.count === 1 }, { status: result.count === 1 ? 200 : 409 });
}
