import { RANKS, rankScore, type RankSlug } from "@/lib/game-data";
import { fakeLookup, isValidMrId } from "@/lib/game/lookup";

const toSlug = (raw: unknown): RankSlug | undefined => {
  const s = String(raw ?? "").toLowerCase().replace(/[^a-z]+/g, "-");
  return RANKS.find((r) => s.startsWith(r.slug))?.slug;
};

export async function GET(req: Request) {
  const id = (new URL(req.url).searchParams.get("id") ?? "").trim();
  if (!isValidMrId(id)) return Response.json({ error: "invalid_id" }, { status: 400 });

  const key = process.env.MARVEL_RIVALS_API_KEY;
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
        if (typeof name === "string" && slug) {
          return Response.json({ officialName: name, rank: slug, rankScore: rankScore(slug), source: "api" });
        }
      }
    } catch {
      // API fora do ar: segue pro falso.
    }
  }
  return Response.json(fakeLookup(id));
}
