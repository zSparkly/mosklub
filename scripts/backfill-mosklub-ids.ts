import { Prisma } from "@prisma/client";

import { db } from "../src/lib/db/client";
import { generateMosklubId } from "../src/lib/mosklub-id";

async function generateUniqueMosklubId() {
  while (true) {
    const mosklubId = generateMosklubId();

    const existing = await db.player.findUnique({
      where: {
        mosklubId,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      return mosklubId;
    }
  }
}

async function main() {
  const players = await db.player.findMany({
    where: {
      mosklubId: null,
    },
    select: {
      id: true,
      name: true,
      isBot: true,
    },
  });

  console.log(
    `Encontrados ${players.length} Players sem mosKlub ID.`,
  );

  for (const player of players) {
    while (true) {
      const mosklubId = await generateUniqueMosklubId();

      try {
        await db.player.update({
          where: {
            id: player.id,
          },
          data: {
            mosklubId,
          },
        });

        console.log(
          `${player.isBot ? "[BOT]" : "[PLAYER]"} ${player.name} -> ${mosklubId}`,
        );

        break;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          continue;
        }

        throw error;
      }
    }
  }

  const remaining = await db.player.count({
    where: {
      mosklubId: null,
    },
  });

  console.log("");
  console.log(`Players ainda sem mosKlub ID: ${remaining}`);

  if (remaining !== 0) {
    throw new Error(
      "Ainda existem Players sem mosKlub ID.",
    );
  }

  console.log("Backfill concluído com sucesso.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });