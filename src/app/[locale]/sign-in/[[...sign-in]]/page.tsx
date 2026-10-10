import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/shell/auth-frame";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";

export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;
  return (
    <AuthFrame>
      <p className="max-w-md rounded-xl border border-border bg-card p-4 text-sm">{locale === "en"
        ? "Already have a mosKlub profile? Sign in using your original Google or email account, then link Discord inside the site. Signing in with a different provider may create a separate login."
        : "Já tem perfil no mosKlub? Entre pelo Google ou e-mail usado originalmente e vincule o Discord dentro do site. Entrar por outro método pode criar um login separado."}</p>
      <SignIn path={`${prefix}/sign-in`} signUpUrl={`${prefix}/sign-up`} forceRedirectUrl={`${prefix}/app`} />
      <Link href="/forgot-password" className="text-sm text-primary hover:underline">{locale === "en" ? "Forgot password?" : "Esqueci minha senha"}</Link>
    </AuthFrame>
  );
}
