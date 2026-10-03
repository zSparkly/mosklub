import { getTranslations } from "next-intl/server";

import { Logo } from "@/components/brand/logo";
import { Link } from "@/i18n/navigation";

export async function LandingFooter() {
  const t = await getTranslations("landing.footer");
  const year = new Date().getFullYear();
  const main = [
    { href: "/", label: t("home") },
    { href: "/#games", label: t("maps") },
    { href: "/#how", label: t("how") },
    { href: "/app/leaderboard", label: t("leaderboard") },
  ];

  return (
    <footer className="mk-landing-footer">
      <div className="mk-landing-footer-grid">
        <div className="mk-landing-footer-brand">
          <Logo size={34} />
          <p>{t("tagline")}</p>
          <div className="mk-landing-footer-socials">
            <a href="https://x.com/moskaesports" aria-label={t("x")} target="_blank" rel="noreferrer">
              <span aria-hidden style={{ maskImage: "url(/icons/social/x-twitter.svg)", WebkitMaskImage: "url(/icons/social/x-twitter.svg)" }} />
            </a>
          </div>
          <small>{t("disclaimer")}</small>
        </div>
        <nav className="mk-landing-footer-nav" aria-label={t("main")}>
          <strong>{t("main")}</strong>
          {main.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <nav className="mk-landing-footer-nav" aria-label={t("help")}>
          <strong>{t("help")}</strong>
          <Link href="/#faq">{t("faq")}</Link>
          <a href="https://x.com/moskaesports" target="_blank" rel="noreferrer">
            {t("x")}
          </a>
          <a href="mailto:teammoska@gmail.com">{t("email")}</a>
        </nav>
      </div>
      <div className="mk-landing-footer-copyright">{t("copyright", { year })}</div>
    </footer>
  );
}
