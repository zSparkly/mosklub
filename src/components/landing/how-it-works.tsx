import { CheckCircle2, Map, Search, Swords, TrendingUp } from "lucide-react";
import { getTranslations } from "next-intl/server";

const STEPS = [
  { key: "queue", Icon: Search },
  { key: "ready", Icon: CheckCircle2 },
  { key: "veto", Icon: Map },
  { key: "match", Icon: Swords },
  { key: "points", Icon: TrendingUp },
] as const;

export async function HowItWorks() {
  const t = await getTranslations("landing.how");
  return (
    <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24">
      <p className="eyebrow" data-reveal>{t("eyebrow")}</p>
      <h2 className="mt-2 text-4xl font-bold md:text-5xl" data-reveal>{t("title")}</h2>
      <ol className="mt-10 grid gap-4 md:grid-cols-5">
        {STEPS.map(({ key, Icon }, i) => (
          <li
            key={key}
            data-reveal
            style={{ "--reveal-delay": `${i * 80}ms` } as React.CSSProperties}
            className="hud-frame relative border border-border bg-card p-5"
          >
            <span className="absolute right-4 top-3 font-display text-3xl font-bold italic text-primary/25">{i + 1}</span>
            <Icon className="size-6 text-primary" aria-hidden />
            <h3 className="mt-4 text-lg font-semibold italic">{t(`steps.${key}.t`)}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{t(`steps.${key}.d`)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
