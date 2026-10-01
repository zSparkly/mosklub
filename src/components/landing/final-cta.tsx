import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function FinalCta() {
  const t = await getTranslations("landing");
  return (
    <section className="relative overflow-hidden border-t border-border/60">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(224,0,0,0.28),transparent_65%)]" aria-hidden />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center" data-reveal>
        <h2 className="text-4xl font-bold md:text-5xl">{t("final.title")}</h2>
        <p className="mt-3 text-muted-foreground">{t("final.text")}</p>
        <Button asChild size="lg" className="hud-frame mt-8 rounded-none px-10 font-display text-base italic">
          <Link href="/sign-up">{t("cta.play")}</Link>
        </Button>
      </div>
    </section>
  );
}
