import { setRequestLocale } from "next-intl/server";
import { AcademyTeaser } from "@/components/landing/academy-teaser";
import { Achievements } from "@/components/landing/achievements";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LeaderboardPreview } from "@/components/landing/leaderboard-preview";
import { SiteHeader } from "@/components/landing/site-header";
import { ScrollReveal } from "@/components/scroll-reveal";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <ScrollReveal />
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <LeaderboardPreview />
        <Achievements />
        <AcademyTeaser />
        <FinalCta />
      </main>
      <LandingFooter />
    </>
  );
}
