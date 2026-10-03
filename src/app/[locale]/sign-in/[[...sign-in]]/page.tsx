import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/shell/auth-frame";
import { routing } from "@/i18n/routing";

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return (
    <AuthFrame>
      <SignIn path={`${prefix}/sign-in`} signUpUrl={`${prefix}/sign-up`} forceRedirectUrl={`${prefix}/app`} />
    </AuthFrame>
  );
}
