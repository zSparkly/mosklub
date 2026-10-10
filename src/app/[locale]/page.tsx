import { getTranslations, setRequestLocale } from "next-intl/server";

import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { CurrentHow as HowItWorks } from "@/components/landing/current-how";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingMotion } from "@/components/landing/landing-motion";
import { SiteHeader } from "@/components/landing/site-header";
import { StickyCta } from "@/components/landing/sticky-cta";

import "@/components/landing/landing-route.css";
import "@/components/landing/landing-flow.css";
import "@/components/landing/public-pages.css";
import "@/components/landing/current-landing.css";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("landing.sticky");

  return (
    <>
      <SiteHeader />
      <main className="mk-landing">
        <div aria-hidden className="mk-ambient mk-ambient-primary" />
        <div aria-hidden className="mk-ambient mk-ambient-secondary" />
        <LandingMotion />
        <Hero />
        <HowItWorks />
        <Faq />
        <FinalCta />
        <StickyCta label={t("label")} note={t("note")} />
      </main>
      <LandingFooter />
    </>
  );
}
