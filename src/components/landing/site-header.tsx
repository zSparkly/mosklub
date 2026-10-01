import { SignedIn, SignedOut } from "@clerk/nextjs";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitch } from "@/components/shell/locale-switch";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function SiteHeader() {
  const t = await getTranslations("landing");
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="mosKlub">
          <Logo size={34} />
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#how" className="hover:text-foreground">{t("nav.how")}</a>
          <a href="#leaderboard" className="hover:text-foreground">{t("nav.leaderboard")}</a>
          <a href="#academy" className="hover:text-foreground">{t("nav.academy")}</a>
        </nav>
        <div className="flex items-center gap-3">
          <LocaleSwitch />
          <SignedOut>
            <Button asChild size="sm" className="hud-frame-sm rounded-none">
              <Link href="/sign-in">{t("cta.enter")}</Link>
            </Button>
          </SignedOut>
          <SignedIn>
            <Button asChild size="sm" className="hud-frame-sm rounded-none">
              <Link href="/app">{t("cta.open")}</Link>
            </Button>
          </SignedIn>
        </div>
      </div>
    </header>
  );
}
