import { OnboardingForm } from "@/components/match/onboarding-form";
import { AuthFrame } from "@/components/shell/auth-frame";
import { HydrationGate } from "@/components/shell/hydration-gate";

export default function OnboardingPage() {
  return (
    <AuthFrame>
      <HydrationGate>
        <OnboardingForm />
      </HydrationGate>
    </AuthFrame>
  );
}
