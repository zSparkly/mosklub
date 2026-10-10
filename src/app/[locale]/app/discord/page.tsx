import { auth } from "@clerk/nextjs/server";
import { redirect } from "@/i18n/navigation";
import { discordIdFor } from "@/lib/discord-account";
import { db } from "@/lib/db/client";
import { ConnectDiscord } from "@/components/match/connect-discord";
import { AuthFrame } from "@/components/shell/auth-frame";

export const dynamic = "force-dynamic";
export default async function DiscordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { userId } = await auth();
  if (!userId) return redirect({ href: "/sign-in", locale });
  const discordId = await discordIdFor(userId, true);
  if (discordId) {
    await db.player.updateMany({ where: { clerkId: userId }, data: { discordId } });
    return redirect({ href: "/app", locale });
  }
  return <AuthFrame><ConnectDiscord /></AuthFrame>;
}
