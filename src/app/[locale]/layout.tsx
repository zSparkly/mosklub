import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ptBR, enUS } from "@clerk/localizations";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { routing } from "@/i18n/routing";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { fontVariables } from "@/lib/fonts";
import { ThemeSwitch } from "@/components/brand/theme-switch";
import "../globals.css";
import "../moskete.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return { title: t("title"), description: t("description"), robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : undefined };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const prefix = locale === routing.defaultLocale ? "" : `/${locale}`;

  return (
    <ClerkProvider
      appearance={clerkAppearance}
      localization={
        locale === "en"
          ? { ...enUS, signIn: { ...enUS.signIn, start: { ...enUS.signIn?.start, subtitle: "to continue to mosKlub" } }, signUp: { ...enUS.signUp, start: { ...enUS.signUp?.start, subtitle: "to continue to mosKlub" } } }
          : { ...ptBR, signIn: { ...ptBR.signIn, start: { ...ptBR.signIn?.start, subtitle: "para continuar no mosKlub" } }, signUp: { ...ptBR.signUp, start: { ...ptBR.signUp?.start, subtitle: "para continuar no mosKlub" } } }
      }
      signInUrl={`${prefix}/sign-in`}
      signUpUrl={`${prefix}/sign-up`}
      signInFallbackRedirectUrl={`${prefix}/app`}
      signUpFallbackRedirectUrl={`${prefix}/app`}
    >
      <html lang={locale} className={fontVariables} data-brand="moska" suppressHydrationWarning>
        <head><script dangerouslySetInnerHTML={{ __html: 'try{document.documentElement.dataset.brand=localStorage.getItem("mosklub-brand")==="moskete"?"moskete":"moska"}catch{}' }} /></head>
        <body className="min-h-screen overflow-x-clip">
          <NextIntlClientProvider>
            {children}
            <Toaster position="top-center" />
            <ThemeSwitch />
            {/* Só em dev: esconde o aviso "Configure your application" do Clerk keyless. */}
            {process.env.NODE_ENV !== "production" ? <style>{"#clerk-components > [class^=\"cl-internal\"] { display: none; }"}</style> : null}
          </NextIntlClientProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
