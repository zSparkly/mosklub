import { OnboardingForm } from "@/components/match/onboarding-form";
import { AuthFrame } from "@/components/shell/auth-frame";
import { redirect } from "@/i18n/navigation";
import { getMe } from "@/lib/db/me";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (await getMe()) return redirect({ href: "/app", locale });
  return (
    <AuthFrame>
      <OnboardingForm />
    </AuthFrame>
  );
}
