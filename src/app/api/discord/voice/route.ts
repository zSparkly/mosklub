import { getMe } from "@/lib/db/me";
import { db } from "@/lib/db/client";
import { discordIdFor } from "@/lib/discord-account";
import type { LiveMatch } from "@/lib/game/types";

export const dynamic = "force-dynamic";
export async function GET() {
  const me = await getMe();
  if (!me?.clerkId) return Response.json({ error: "discord_required" }, { status: 403 });
  const discordId = await discordIdFor(me.clerkId);
  if (!discordId) return Response.json({ error: "discord_required" }, { status: 403 });
  const seat = await db.matchPlayer.findFirst({
    where: { playerId: me.id, match: { status: { in: ["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"] } } },
    include: { match: true },
  });
  if (!seat) return Response.json({ active: false }, { headers: { "Cache-Control": "no-store" } });
  const match = seat.match.state as unknown as LiveMatch;
  const team = match.teams.A.includes(me.id) ? "A" : match.teams.B.includes(me.id) ? "B" : null;
  if (!team) return Response.json({ active: false });
  const [room] = await db.$queryRaw<{ channelId: string | null; guildId: string; memberIds: string[] }[]>`SELECT "channelId","guildId","memberIds" FROM "DiscordVoiceRoom" WHERE "matchId"=${match.id} AND "team"=${team}`;
  const url = room?.channelId && room.memberIds.includes(discordId) ? `https://discord.com/channels/${room.guildId}/${room.channelId}` : null;
  return Response.json({ active: true, matchId: match.id, team, url, needsJoin: !!room?.channelId && !room.memberIds.includes(discordId) }, { headers: { "Cache-Control": "no-store" } });
}
