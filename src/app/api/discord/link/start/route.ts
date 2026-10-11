import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { makeDiscordState } from "@/lib/discord-oauth-state";

export async function POST() {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const clientId = process.env.DISCORD_CLIENT_ID;
  const secret = process.env.CLERK_SECRET_KEY;
  if (!clientId || !secret || !process.env.DISCORD_CLIENT_SECRET) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const state = makeDiscordState(userId, sessionId, secret);
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({ client_id: clientId, response_type: "code", scope: "identify", prompt: "consent", state,
    redirect_uri: "https://mosklub.com/api/discord/link/callback" }).toString();
  const response = NextResponse.json({ url: url.toString() }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set("__Host-discord-link", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}
