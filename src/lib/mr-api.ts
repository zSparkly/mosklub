import { RANKS, rankScore, type RankSlug } from "@/lib/game-data";
import { fakeLookup, type Lookup } from "@/lib/game/lookup";

const toSlug = (raw: unknown): RankSlug | undefined => {
  const s = String(raw ?? "")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-");
  return RANKS.find((r) => s.startsWith(r.slug))?.slug;
};

/** Nome e rank oficiais. Em produção, sem API, devolve null e o jogador informa à mão. */
export async function lookupPlayer(id: string, env: Record<string, string | undefined> = process.env): Promise<Lookup | null> {
  const key = env.MARVEL_RIVALS_API_KEY;
  if (key) {
    try {
      const r = await fetch(`https://marvelrivalsapi.com/api/v1/player/${id}`, {
        headers: { "x-api-key": key },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      if (r.ok) {
        const j = await r.json();
        const name = j?.name ?? j?.player?.name;
        const slug = toSlug(j?.player?.rank?.rank ?? j?.rank);
        if (typeof name === "string" && slug) return { officialName: name, rank: slug, rankScore: rankScore(slug), source: "api" };
      }
    } catch {
      // API fora do ar
    }
  }
  return env.NODE_ENV === "production" ? null : fakeLookup(id);
}
