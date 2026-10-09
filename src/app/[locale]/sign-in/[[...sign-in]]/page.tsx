import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/shell/auth-frame";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return (
    <AuthFrame>
      <SignIn path={`${prefix}/sign-in`} signUpUrl={`${prefix}/sign-up`} forceRedirectUrl={`${prefix}/app`} />
      <Link href="/forgot-password" className="text-sm text-primary hover:underline">{locale === "en" ? "Forgot password?" : "Esqueci minha senha"}</Link>
    </AuthFrame>
  );
}
