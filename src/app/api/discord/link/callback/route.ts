import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { validDiscordState } from "@/lib/discord-oauth-state";

export async function GET(req: NextRequest) {
  const finish = (error?: string) => {
    const response = NextResponse.redirect(`https://mosklub.com/app/discord${error ? `?link_error=${error}` : "?check=1"}`);
    response.cookies.set("__Host-discord-link", "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };
  const { userId, sessionId } = await auth();
  const secret = process.env.CLERK_SECRET_KEY;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!userId || !sessionId || !secret || !clientId || !clientSecret) return finish("session");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  if (!validDiscordState(state, req.cookies.get("__Host-discord-link")?.value, userId, sessionId, secret)) return finish("session");
  const code = req.nextUrl.searchParams.get("code");
  if (!code || req.nextUrl.searchParams.has("error")) return finish("cancelled");
  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "authorization_code", code,
        redirect_uri: "https://mosklub.com/api/discord/link/callback" }), signal: AbortSignal.timeout(15_000) });
    if (!tokenResponse.ok) return finish("failed");
    const token = await tokenResponse.json();
    if (typeof token.access_token !== "string" || !(token.scope ?? "").split(" ").includes("identify")) return finish("failed");
    const identityResponse = await fetch("https://discord.com/api/v10/users/@me", { headers: { Authorization: `Bearer ${token.access_token}` }, signal: AbortSignal.timeout(15_000) });
    if (!identityResponse.ok) return finish("failed");
    const identity = await identityResponse.json();
    if (typeof identity.id !== "string" || !/^\d{17,20}$/.test(identity.id)) return finish("failed");
    await db.$transaction(async tx => {
      const existing = await tx.player.findUnique({ where: { discordId: identity.id }, select: { clerkId: true } });
      if (existing && existing.clerkId !== userId) throw new Error("claimed");
      const links = await tx.$queryRaw<{clerkId:string;discordId:string}[]>`SELECT "clerkId","discordId" FROM "DiscordAccountLink" WHERE "discordId"=${identity.id} OR "clerkId"=${userId}`;
      if (links.some(link => link.clerkId !== userId || link.discordId !== identity.id)) throw new Error("claimed");
      await tx.$executeRaw`INSERT INTO "DiscordAccountLink" ("clerkId","discordId") VALUES (${userId},${identity.id}) ON CONFLICT ("clerkId") DO NOTHING`;
      const [saved] = await tx.$queryRaw<{discordId:string}[]>`SELECT "discordId" FROM "DiscordAccountLink" WHERE "clerkId"=${userId}`;
      if (saved?.discordId !== identity.id) throw new Error("claimed");
      await tx.player.updateMany({ where: { clerkId: userId }, data: { discordId: identity.id } });
    });
    return finish();
  } catch (error) {
    return finish(error instanceof Error && error.message === "claimed" ? "claimed" : "failed");
  }
}
