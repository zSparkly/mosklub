import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitch } from "@/components/shell/locale-switch";

export async function LandingFooter() {
  const t = await getTranslations("landing.footer");
  return (
    <footer className="border-t border-border/60 bg-sidebar">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row">
        <Logo size={28} />
        <div className="text-center md:text-right">
          <p>{t("rights")}</p>
          <p className="text-xs">{t("unofficial")}</p>
        </div>
        <LocaleSwitch />
      </div>
    </footer>
  );
}
