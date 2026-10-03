import { auth } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { rankScore } from "@/lib/game-data";
import { db } from "@/lib/db/client";
import { favoriteHeroes } from "@/lib/game/heroes";
import { parseOnboarding } from "@/lib/game/onboarding";
import { lookupPlayer } from "@/lib/mr-api";

const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return fail("unauthorized", 401);
  const input = parseOnboarding(await req.json().catch(() => null));
  if (!input) return fail("invalid", 400);
  const found = await lookupPlayer(input.mrId);
  const name = found?.officialName ?? input.manual?.name;
  const rank = found?.rank ?? input.manual?.rank;
  if (!name || !rank) return fail("manual_required", 422);
  try {
    await db.player.create({
      data: {
        clerkId: userId,
        mrId: input.mrId,
        name,
        nickname: input.nickname,
        rank,
        rankScore: rankScore(rank),
        rankSource: found ? "api" : "manual",
        playRole: input.playRole,
        favoriteHeroes: favoriteHeroes(input.playRole, input.mrId),
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail(String(e.meta?.target ?? "").includes("mrId") ? "mr_id_taken" : "already", 409);
    }
    throw e;
  }
  return Response.json({ ok: true }, { status: 201 });
}
