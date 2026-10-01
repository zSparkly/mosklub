import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { heroImg } from "@/lib/game-data";

const STRIP = ["psylocke", "magneto", "hela", "emma-frost", "spider-man", "luna-snow", "venom", "gambit", "phoenix", "rocket-raccoon", "the-thing", "jubilee"];

export async function Hero() {
  const t = await getTranslations("landing");
  const pills = t.raw("hero.pills") as string[];
  return (
    <section className="relative isolate overflow-hidden pt-16">
      <Image src="/brand/moska-banner.jpg" alt="" fill priority className="-z-20 object-cover opacity-35" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(224,0,0,0.25),transparent_60%),linear-gradient(to_bottom,rgba(8,8,10,0.3),var(--background)_92%)]" />
      <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="relative mb-6 animate-in fade-in zoom-in-95 duration-700 fill-mode-both">
          <div className="absolute inset-0 -z-10 animate-pulse-glow rounded-full blur-2xl" />
          <Image src="/brand/moska-logo.jpg" alt="mosKa" width={132} height={132} className="hud-frame" priority />
        </div>
        <p style={{ animationDelay: "80ms" }}
          className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both eyebrow mb-3">
          {t("hero.eyebrow")}
        </p>
        <h1
          style={{ animationDelay: "140ms" }}
          className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both text-chrome text-6xl font-bold tracking-tight md:text-8xl"
        >
          {t("hero.title")}
        </h1>
        <p
          style={{ animationDelay: "200ms" }}
          className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both mt-5 max-w-2xl text-balance text-base text-muted-foreground md:text-lg"
        >
          {t("hero.subtitle")}
        </p>
        <div style={{ animationDelay: "260ms" }}
          className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="hud-frame rounded-none px-8 font-display text-base italic">
            <Link href="/sign-up">{t("cta.play")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="hud-frame rounded-none border-border px-8">
            <a href="#leaderboard">{t("cta.board")}</a>
          </Button>
        </div>
        <ul style={{ animationDelay: "320ms" }}
          className="animate-in fade-in slide-in-from-bottom-3 duration-700 fill-mode-both mt-8 flex flex-wrap justify-center gap-2">
          {pills.map((p) => (
            <li key={p} className="hud-frame-sm border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground">
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative border-y border-border/60 bg-card/40 py-4" aria-hidden>
        <div className="flex w-max animate-[mk-marquee_40s_linear_infinite] gap-3 motion-reduce:animate-none">
          {[...STRIP, ...STRIP].map((h, i) => (
            <Image key={`${h}-${i}`} src={heroImg(h)} alt="" width={56} height={56} className="hud-frame-sm bg-panel opacity-80" />
          ))}
        </div>
      </div>
    </section>
  );
}
