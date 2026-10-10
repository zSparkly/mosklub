import { OnboardingForm } from "@/components/match/onboarding-form";
import { AuthFrame } from "@/components/shell/auth-frame";
import { redirect } from "@/i18n/navigation";
import { getMe } from "@/lib/db/me";
import { auth } from "@clerk/nextjs/server";
import { discordIdFor, discordRequired } from "@/lib/discord-account";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { userId } = await auth();
  if (userId && discordRequired() && !await discordIdFor(userId)) return redirect({ href: "/app/discord", locale });
  if (await getMe()) return redirect({ href: "/app", locale });
  return (
    <AuthFrame>
      <OnboardingForm />
    </AuthFrame>
  );
}
