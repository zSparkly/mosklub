import { auth } from "@clerk/nextjs/server";
import { db } from "./client";
import { discordIdFor, discordRequired } from "@/lib/discord-account";

export async function getMe() {
  const { userId } = await auth();
  const player = userId
    ? await db.player.findUnique({
        where: { clerkId: userId },
      })
    : null;
  if (!player || !discordRequired()) return player;
  const discordId = await discordIdFor(userId!);
  if (player.discordId !== discordId) await db.player.update({ where: { id: player.id }, data: { discordId } });
  return discordId ? { ...player, discordId } : null;
}

export const isMod = (
  p: { role: string } | null,
) =>
  p?.role === "OWNER" ||
  p?.role === "MOD" ||
  p?.role === "ADMIN";
