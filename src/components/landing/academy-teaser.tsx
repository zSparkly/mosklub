import { GraduationCap } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function AcademyTeaser() {
  const t = await getTranslations("landing.academy");
  const c = await getTranslations("common");
  return (
    <section id="academy" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24">
      <div data-reveal className="hud-frame relative overflow-hidden border border-border bg-card p-8 md:p-12">
        <div className="absolute -right-20 -top-20 size-64 rounded-full bg-primary/20 blur-3xl" aria-hidden />
        <span className="hud-frame-sm inline-block border border-primary/60 bg-primary/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-brand-300">
          {c("comingSoon")}
        </span>
        <h2 className="mt-4 flex items-center gap-3 text-3xl font-bold md:text-4xl">
          <GraduationCap className="size-8 text-primary" aria-hidden /> {t("title")}
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">{t("text")}</p>
      </div>
    </section>
  );
}
