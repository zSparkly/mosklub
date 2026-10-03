// Uso: pnpm season:close -- --name "Season 2"   (no container: node dist/season-close.mjs --name "Season 2")
import { parseArgs } from "node:util";
import type { PrismaClient } from "@prisma/client";
import { currentSeason, leaderboard } from "@/lib/db/queries";
import { ACTIVE_STATUSES } from "@/lib/game/types";

export async function closeSeason(db: PrismaClient, now: Date, nextName: string) {
  const open = await db.match.count({ where: { status: { in: [...ACTIVE_STATUSES, "UNDER_REVIEW"] } } });
  if (open > 0) throw new Error(`${open} partida(s) ativa(s) ou em revisão; resolva antes de fechar`);
  const season = await currentSeason(db);
  const rows = await leaderboard(db, season.id);
  await db.$transaction([
    db.seasonResult.createMany({
      data: rows.map((r) => ({
        seasonId: season.id,
        playerId: r.player.id,
        position: r.position,
        points: r.points,
        wins: r.wins,
        losses: r.losses,
        rewardEligible: r.rewardEligible,
      })),
    }),
    db.season.update({ where: { id: season.id }, data: { endedAt: now } }),
    db.season.create({ data: { name: nextName, startedAt: now } }),
  ]);
  return rows.filter((r) => r.rewardEligible);
}

async function cli() {
  const { values } = parseArgs({ args: process.argv.slice(2).filter((a) => a !== "--"), options: { name: { type: "string" } } });
  if (!values.name) throw new Error("--name obrigatório");
  const { db } = await import("@/lib/db/client");
  const eligible = await closeSeason(db, new Date(), values.name);
  const players = await db.player.findMany({ where: { id: { in: eligible.map((r) => r.player.id) } } });
  const mrIds = new Map(players.map((p) => [p.id, p.mrId]));
  console.log("posicao;nome;mrId;pontos");
  for (const r of eligible) console.log(`${r.position};${r.player.name};${mrIds.get(r.player.id) ?? ""};${r.points}`);
  await db.$disconnect();
}

// Roda só quando chamado direto (tsx em dev ou o bundle no container), nunca no import dos testes.
if (/season-close\.(ts|mjs)$/.test(process.argv[1] ?? "")) {
  cli().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
