import { timingSafeEqual } from "node:crypto";
import { verifyToken } from "@clerk/backend";
import type { PrismaClient } from "@prisma/client";
import { discordIdFor, discordRequired } from "@/lib/discord-account";

export type Verify = (token: string) => Promise<string | null>;

const same = (a: string, b: string) => {
  const left = Buffer.from(a), right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * Token do Clerk vira o player do clerkId.
 * "bot:<RT_BOT_SECRET>:<id>" só vale com segredo de 32+ chars e só pra jogador isBot.
 */
export function makeVerify(db: PrismaClient, env: Record<string, string | undefined> = process.env): Verify {
  return async (token) => {
    if (!token) return null;
    if (token.startsWith("bot:")) {
      if (env.RT_BOT_EXPIRES && Date.now() >= Number(env.RT_BOT_EXPIRES)) return null;
      const [, secret = "", id = ""] = token.split(":");
      const expected = env.RT_BOT_SECRET ?? "";
      if (expected.length < 32 || !same(secret, expected)) return null;
      const p = await db.player.findUnique({ where: { id } });
      return p?.isBot ? p.id : null;
    }
    try {
      const { sub } = await verifyToken(token, {
        secretKey: env.CLERK_SECRET_KEY,
        authorizedParties: env.SITE_URL ? [env.SITE_URL] : undefined,
        // Só em dev: tolera relógio da máquina fora de sincronia (o padrão do Clerk é 5s).
        clockSkewInMs: env.NODE_ENV === "production" ? undefined : 120_000,
      });
      const p = await db.player.findUnique({ where: { clerkId: sub } });
      if (!p) return null;
      if (discordRequired()) {
        const discordId = await discordIdFor(sub);
        if (p.discordId !== discordId) await db.player.update({ where: { id: p.id }, data: { discordId } });
        if (!discordId) return null;
      }
      return p.id;
    } catch {
      return null;
    }
  };
}
