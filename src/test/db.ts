import { PrismaClient } from "@prisma/client";

export const tdb = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL_TEST,
});

export async function resetDb() {
  await tdb.$executeRawUnsafe(
    'TRUNCATE "PointTx", "ChatMessage", "MatchPlayer", "Match", "SeasonResult", "Player", "Season" RESTART IDENTITY CASCADE',
  );

  await tdb.$executeRawUnsafe(
    `INSERT INTO "Season" ("name") VALUES ('Season 1')`,
  );
}

export async function mkPlayers(
  n: number,
  rankScore = 1000,
) {
  const data = Array.from(
    { length: n },
    (_, i) => ({
      id: `p${i}`,
      mosklubId: `MSK-TEST${String(i).padStart(4, "0")}`,
      name: `P${i}`,
      rank: "diamond",
      rankScore,
      isBot: true,
    }),
  );

  await tdb.player.createMany({
    data,
  });

  return data.map((d) => d.id);
}