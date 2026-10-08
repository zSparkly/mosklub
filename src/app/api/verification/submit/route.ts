import { auth } from "@clerk/nextjs/server";

import { db } from "@/lib/db/client";

const fail = (
  error: string,
  status: number,
) =>
  Response.json(
    { error },
    { status },
  );

export async function POST() {
  const { userId } = await auth();

  if (!userId) {
    return fail("unauthorized", 401);
  }

  const player =
    await db.player.findUnique({
      where: {
        clerkId: userId,
      },
      select: {
        id: true,
        verificationStatus: true,
      },
    });

  if (!player) {
    return fail(
      "player_not_found",
      404,
    );
  }

  if (
    player.verificationStatus ===
    "APPROVED"
  ) {
    return fail(
      "already_approved",
      409,
    );
  }

  if (
    player.verificationStatus ===
    "PENDING"
  ) {
    return fail(
      "already_pending",
      409,
    );
  }

  const updated =
    await db.player.update({
      where: {
        id: player.id,
      },
      data: {
        verificationStatus:
          "PENDING",

        verificationRequestedAt:
          new Date(),

        // Se o jogador foi rejeitado anteriormente
        // e está reenviando, limpamos o motivo antigo.
        verificationRejectionReason:
          null,
      },
      select: {
        verificationStatus: true,
        verificationRequestedAt: true,
      },
    });

  return Response.json({
    ok: true,
    verificationStatus:
      updated.verificationStatus,
    verificationRequestedAt:
      updated.verificationRequestedAt,
  });
}