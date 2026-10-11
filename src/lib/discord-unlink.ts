import { createClerkClient } from "@clerk/backend";
import type { PrismaClient } from "@prisma/client";
import { clearDiscordCache } from "./discord-account";

export async function unlinkDiscord(db: PrismaClient, playerId: string) {
  const player = await db.player.findUnique({where:{id:playerId}});
  if (!player?.clerkId || player.isBot) return "unauthorized";
  const active = await db.match.findFirst({where:{status:{in:["READY_CHECK","MAP_VETO","LOBBY_CREATING","IN_PROGRESS"]},seats:{some:{playerId}}},select:{id:true}});
  if (active) return "busy";
  const client = createClerkClient({secretKey:process.env.CLERK_SECRET_KEY});
  const user = await client.users.getUser(player.clerkId);
  const discord = user.externalAccounts.filter(a => ["discord","oauth_discord"].includes(a.provider));
  const otherLogin = user.externalAccounts.some(a => !["discord","oauth_discord"].includes(a.provider) && a.verification?.status === "verified") ||
    (user.passwordEnabled && user.emailAddresses.some(e => e.verification?.status === "verified"));
  if (discord.length && !otherLogin) return "only_login";
  for (const account of discord) await client.users.deleteUserExternalAccount({userId:player.clerkId,externalAccountId:account.id});
  await db.$transaction(async tx => {
    await tx.$executeRaw`DELETE FROM "DiscordAccountLink" WHERE "clerkId"=${player.clerkId}`;
    await tx.player.update({where:{id:playerId},data:{discordId:null}});
  });
  clearDiscordCache(player.clerkId);
  return null;
}
