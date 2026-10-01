import { getTranslations } from "next-intl/server";
import { RankBadge } from "@/components/match/rank-badge";
import { TagList } from "@/components/match/tag-badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { createInitialState, leaderboard } from "@/lib/sim/engine";
import { cn } from "@/lib/utils";

export async function LeaderboardPreview() {
  const t = await getTranslations("landing.board");
  const top = leaderboard(createInitialState(42, 0)).slice(0, 5);
  return (
    <section id="leaderboard" className="scroll-mt-20 border-y border-border/60 bg-card/30">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-24 md:grid-cols-[1fr_1.4fr]">
        <div data-reveal="left">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h2 className="mt-2 text-4xl font-bold md:text-5xl">{t("title")}</h2>
          <Button asChild variant="outline" className="hud-frame-sm mt-6 rounded-none">
            <Link href="/app/leaderboard">{t("cta")}</Link>
          </Button>
        </div>
        <ol data-reveal="right" className="flex flex-col gap-2">
          {top.map((r) => (
            <li
              key={r.player.id}
              className={cn(
                "hud-frame-sm flex items-center gap-3 border border-border bg-card px-4 py-3",
                r.position === 1 && "border-primary/70 shadow-glow",
              )}
            >
              <span className="w-6 font-display text-xl font-bold italic text-primary">{r.position}</span>
              <RankBadge rank={r.player.rank} size={28} />
              <span className="min-w-0 truncate font-semibold">{r.player.name}</span>
              <TagList tags={r.player.tags} />
              <span className="ml-auto tnum font-display text-lg font-bold">
                {r.points} <span className="text-xs font-normal text-muted-foreground">{t("pts")}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
