"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/i18n/navigation";

export type SiteNavLink = { href: string; label: string };

export function MarketingNav({ links }: { links: SiteNavLink[] }) {
  return (
    <nav className="hidden items-center gap-7 md:flex">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-card text-sm font-semibold text-ink-muted transition hover:text-white focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-400"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function MobileMenu({ links, signedIn }: { links: SiteNavLink[]; signedIn: boolean }) {
  const t = useTranslations("landing.nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onEscape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div ref={ref} className="md:hidden">
      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        className="grid h-11 w-11 place-items-center rounded-pill border border-line bg-surface-1/75 text-ink transition hover:border-line-strong hover:bg-surface-2/80"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute inset-x-3 top-[calc(100%+8px)] z-50 overflow-hidden rounded-panel border border-line-strong bg-surface-1 p-2 shadow-2xl shadow-black/80">
          <nav className="flex flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-card px-4 py-3 font-display text-base font-bold text-white transition hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {!signedIn && (
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-line pt-2">
              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className="flex h-11 items-center justify-center rounded-card border border-line-strong bg-white/4 font-display text-sm font-bold text-white transition hover:bg-white/8"
              >
                {t("signIn")}
              </Link>
              <Button asChild className="h-11 gap-1.5 text-sm">
                <Link href="/sign-up" onClick={() => setOpen(false)}>
                  {t("play")} <ArrowUpRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
