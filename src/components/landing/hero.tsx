import { ArrowDown, ArrowRight, Headphones } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { MatchRoomMock } from "./match-room-mock";
import { MapsCarousel } from "./maps-carousel";

export async function Hero() {
  const t = await getTranslations("landing");
  const en = (await getLocale()) === "en";
  return <>
    <section data-motion="hero" className="mk-hero">
      <div className="mk-hero-grid">
        <div className="mk-hero-copy">
          <p data-motion="hero-eyebrow" className="mk-hero-eyebrow"><span aria-hidden />{t("hero.badge")}</p>
          <h1 data-motion="hero-title" className="mk-hero-title"><span className="mk-hero-title-line">{t("hero.title")}</span><span className="mk-hero-title-line mk-hero-title-line-2">{t("hero.titleSecondLine")}</span></h1>
          <p data-motion="hero-subtitle" className="mk-hero-subtitle">{en ? "Competitive 6v6 Marvel Rivals MIX. Play solo or with a Duo, join balanced teams, veto maps and meet your team in a private Discord voice room." : "MIX competitivo 6v6 de Marvel Rivals. Jogue solo ou em Duo, encontre times equilibrados, vete mapas e entre na sala de voz privada do seu time no Discord."}</p>
          <div data-motion="hero-ctas" className="mk-hero-actions"><Link href="/app" className="mk-route-button mk-route-button-primary">{t("hero.primaryCta")}<ArrowRight aria-hidden /></Link><Link href="#how" className="mk-route-button mk-route-button-secondary">{t("hero.secondaryCta")}<ArrowDown aria-hidden /></Link></div>
          <a href="https://discord.gg/caTtDwBXhX" target="_blank" rel="noopener noreferrer" className="mk-hero-reward"><span className="mk-hero-reward-icon" aria-hidden><Headphones /></span><span><small>{en ? "Official MIX community" : "Comunidade oficial do MIX"}</small><strong>{en ? "Your team has its own Discord room" : "Seu time tem uma sala no Discord"}</strong></span><ArrowRight aria-hidden /></a>
        </div>
        <div id="estimate" data-motion="hero-stage" className="mk-hero-stage"><MatchRoomMock /></div>
      </div>
    </section>
    <section id="games" className="mk-section mk-games">
      <div className="mk-section-heading mk-games-heading"><div><p className="mk-section-index">{en ? "Current matchmaking pool" : "Pool atual do matchmaking"}</p><h2>{t("maps.title")}</h2></div><div className="mk-games-heading-copy"><p>{t("maps.description")}</p><Link href="#how">{t("maps.cta")}<ArrowRight aria-hidden /></Link></div></div>
      <MapsCarousel />
    </section>
  </>;
}
