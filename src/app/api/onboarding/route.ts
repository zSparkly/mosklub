import { auth } from "@clerk/nextjs/server";
import { requestJson } from "@/lib/request-json";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db/client";
import { generateMosklubId } from "@/lib/mosklub-id";
import { validRoles } from "@/lib/game/player-roles";
import { discordIdFor, discordRequired } from "@/lib/discord-account";

const fail = (
  error: string,
  status: number,
) =>
  Response.json(
    { error },
    { status },
  );

const PLAYER_ROLES = [
  "SUP",
  "DPS",
  "TANK",
  "FLEX",
] as const;

function isValidRole(
  value: unknown,
): value is (typeof PLAYER_ROLES)[number] {
  return (
    typeof value === "string" &&
    PLAYER_ROLES.some(
      (role) => role === value,
    )
  );
}

async function generateUniqueMosklubId() {
  while (true) {
    const mosklubId =
      generateMosklubId();

    const existing =
      await db.player.findUnique({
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

export async function POST(
  req: Request,
) {
  const { userId } =
    await auth();
  const discordId = userId && discordRequired() ? await discordIdFor(userId) : null;
  if (userId && discordRequired() && !discordId) return fail("discord_required", 403);

  if (!userId) {
    return fail(
      "unauthorized",
      401,
    );
  }

  const body = await requestJson(req);

  if (
    !body ||
    typeof body !== "object"
  ) {
    return fail(
      "invalid",
      400,
    );
  }

  const nickname =
    typeof body.nickname ===
    "string"
      ? body.nickname.trim()
      : "";

  if (
    !nickname ||
    nickname.length > 24
  ) {
    return fail(
      "invalid",
      400,
    );
  }

  const playRole =
    isValidRole(body.playRole)
      ? body.playRole
      : "FLEX";
  const playRoles = body.playRoles ?? [playRole];
  if (!validRoles(playRoles)) return fail("invalid_roles", 400);

  const existingPlayer =
    await db.player.findUnique({
      where: {
        clerkId: userId,
      },
      select: {
        id: true,
      },
    });

  if (existingPlayer) {
    return fail(
      "already",
      409,
    );
  }

  while (true) {
    const mosklubId =
      await generateUniqueMosklubId();

    try {
      await db.player.create({
        data: {
          discordId,
          clerkId: userId,
          mosklubId,

          // Apelido dentro do mosKlub.
          // O usuário pode escolher isso.
          nickname,

          // O nick oficial do Marvel Rivals
          // ("name") NÃO é definido aqui.
          // Será preenchido pela moderação
          // durante a aprovação da conta.

          rank:
            "UNVERIFIED",

          rankScore:
            1000,

          rankSource:
            "unverified",

          playRole: playRoles[0],
          playRoles,

          verificationStatus:
            "NOT_SUBMITTED",
        },
      });

      break;
    } catch (error) {
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const target =
          String(
            error.meta
              ?.target ?? "",
          );

        // Extremamente improvável, mas se
        // o ID público colidir, gera outro.
        if (
          target.includes(
            "mosklubId",
          )
        ) {
          continue;
        }

        // Por exemplo: clerkId duplicado.
        return fail(
          "already",
          409,
        );
      }

      throw error;
    }
  }

  return Response.json(
    {
      ok: true,
    },
    {
      status: 201,
    },
  );
}
