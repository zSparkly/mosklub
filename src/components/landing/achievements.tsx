import { Trophy } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function Achievements() {
  const t = await getTranslations("landing.achievements");
  const items = t.raw("items") as string[];
  return (
    <section className="mx-auto max-w-6xl px-4 py-24">
      <p className="eyebrow" data-reveal>{t("eyebrow")}</p>
      <h2 className="mt-2 text-4xl font-bold md:text-5xl" data-reveal>{t("title")}</h2>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
        {items.map((it, i) => (
          <li
            key={it}
            data-reveal
            style={{ "--reveal-delay": `${i * 70}ms` } as React.CSSProperties}
            className="hud-frame flex items-center gap-3 border border-border bg-gradient-to-br from-accent/60 to-card p-5"
          >
            <Trophy className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="font-display font-semibold italic">{it}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
