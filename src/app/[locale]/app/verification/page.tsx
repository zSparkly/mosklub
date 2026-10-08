import { VerificationPage } from "@/components/verification/verification-page";
import { redirect } from "@/i18n/navigation";
import { getMe, isMod } from "@/lib/db/me";

export default async function Page({
  params,
}: {
  params: Promise<{
    locale: string;
  }>;
}) {
  const { locale } = await params;
  const me = await getMe();

  if (!me) {
    return redirect({
      href: "/app/onboarding",
      locale,
    });
  }

  // Conta já aprovada ou membro da staff:
  // não precisa permanecer na tela de verificação.
  if (
    me.verificationStatus === "APPROVED" ||
    isMod(me)
  ) {
    return redirect({
      href: "/app",
      locale,
    });
  }

  return (
    <VerificationPage
      mosklubId={me.mosklubId}
      nickname={me.nickname}
      status={me.verificationStatus}
      rejectionReason={
        me.verificationRejectionReason
      }
      requestedAt={
        me.verificationRequestedAt?.toISOString() ??
        null
      }
    />
  );
}