import { createClerkClient } from "@clerk/backend";
import { db } from "@/lib/db/client";

export const discordRequired = () => process.env.DISCORD_REQUIRED === "1";
export function verifiedDiscordId(user: { externalAccounts: readonly { provider: string; providerUserId: string; verification: { status: string } | null }[] }) {
  const account = user.externalAccounts.find(a => ["discord", "oauth_discord"].includes(a.provider) && a.verification?.status === "verified");
  return account && /^\d{17,20}$/.test(account.providerUserId) ? account.providerUserId : null;
}
const cache = new Map<string, { until: number; value: string | null }>();
export function clearDiscordCache(clerkId: string) { cache.delete(clerkId); }
export async function discordIdFor(clerkId: string, fresh = false) {
  const [direct] = await db.$queryRaw<{discordId:string}[]>`SELECT "discordId" FROM "DiscordAccountLink" WHERE "clerkId"=${clerkId}`;
  if (direct) return direct.discordId;
  const saved = cache.get(clerkId);
  if (!fresh && saved && saved.until > Date.now()) {
    if (!saved.value) return null;
    const [owner] = await db.$queryRaw<{clerkId:string}[]>`SELECT "clerkId" FROM "DiscordAccountLink" WHERE "discordId"=${saved.value}`;
    return owner && owner.clerkId !== clerkId ? null : saved.value;
  }
  const client = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  let value = verifiedDiscordId(await client.users.getUser(clerkId));
  if (value) {
    const [owner] = await db.$queryRaw<{clerkId:string}[]>`SELECT "clerkId" FROM "DiscordAccountLink" WHERE "discordId"=${value}`;
    if (owner && owner.clerkId !== clerkId) value = null;
  }
  if (cache.size > 5000) cache.clear();
  cache.set(clerkId, { value, until: Date.now() + 30_000 });
  return value;
}
