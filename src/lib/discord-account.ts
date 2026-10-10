import { createClerkClient } from "@clerk/backend";

export const discordRequired = () => process.env.DISCORD_REQUIRED === "1";
export function verifiedDiscordId(user: { externalAccounts: readonly { provider: string; providerUserId: string; verification: { status: string } | null }[] }) {
  const account = user.externalAccounts.find(a => ["discord", "oauth_discord"].includes(a.provider) && a.verification?.status === "verified");
  return account && /^\d{17,20}$/.test(account.providerUserId) ? account.providerUserId : null;
}
const cache = new Map<string, { until: number; value: string | null }>();
export async function discordIdFor(clerkId: string, fresh = false) {
  const saved = cache.get(clerkId);
  if (!fresh && saved && saved.until > Date.now()) return saved.value;
  const client = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  const value = verifiedDiscordId(await client.users.getUser(clerkId));
  if (cache.size > 5000) cache.clear();
  cache.set(clerkId, { value, until: Date.now() + 30_000 });
  return value;
}
