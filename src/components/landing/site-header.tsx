import {
  SignOutButton,
} from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import {
  ArrowUpRight,
  LogOut,
} from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Logo } from "@/components/brand/logo";
import { LocaleSwitch } from "@/components/shell/locale-switch";
import { Link } from "@/i18n/navigation";

import { HeaderScrollState } from "./header-scroll-state";
import {
  MarketingNav,
  MobileMenu,
  type SiteNavLink,
} from "./site-nav";

export async function SiteHeader() {
  const t =
    await getTranslations(
      "landing.nav",
    );

  const { userId } =
    await auth();

  const links: SiteNavLink[] = [
    {
      href: "/#games",
      label: t("maps"),
    },
    {
      href: "/#how",
      label: t("how"),
    },
    {
      href: "/#faq",
      label: t("faq"),
    },
  ];

  return (
    <header className="mk-site-header sticky top-0 z-50 border-b border-white/5 bg-surface-1/40 backdrop-blur-xl">
      <HeaderScrollState />

      <div className="mk-site-header-inner flex h-16 w-full items-center gap-3 px-3 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-8">
          <MobileMenu
            links={links}
            signedIn={Boolean(
              userId,
            )}
          />

          <Link
            href="/"
            className="flex min-w-0 shrink items-center"
          >
            <Logo size={34} />
          </Link>

          <MarketingNav
            links={links}
          />
        </div>

        <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          <LocaleSwitch className="hidden h-11 sm:inline-flex" />

          {!userId && (
            <Link
              href="/sign-in"
              className="mk-header-sign-in hidden h-11 items-center rounded-card border border-line-strong bg-white/4 px-4 font-display text-sm font-bold text-white transition hover:bg-white/8 sm:flex"
            >
              {t("signIn")}
            </Link>
          )}

          <Link
            href={
              userId
                ? "/app"
                : "/sign-up"
            }
            className="inline-flex h-11 items-center gap-1.5 rounded-card bg-primary px-4 font-display text-sm font-bold text-white transition hover:bg-brand-400"
          >
            {userId
              ? t("open")
              : t("play")}

            <ArrowUpRight
              className="h-4 w-4"
              aria-hidden
            />
          </Link>

          {userId && (
            <SignOutButton redirectUrl="/">
              <button
                type="button"
                className="hidden h-11 items-center gap-2 rounded-card border border-line-strong bg-white/4 px-4 font-display text-sm font-bold text-white transition hover:bg-white/8 sm:inline-flex"
              >
                <LogOut
                  className="h-4 w-4"
                  aria-hidden
                />

                {t("signOut")}
              </button>
            </SignOutButton>
          )}
        </div>
      </div>
    </header>
  );
}