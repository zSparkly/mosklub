import { auth } from "@clerk/nextjs/server";

import { db } from "@/lib/db/client";
import { requestJson } from "@/lib/request-json";
import { validParticipationDeclaration } from "@/lib/eligibility";
import { discordIdFor, discordRequired } from "@/lib/discord-account";

const fail = (
  error: string,
  status: number,
) =>
  Response.json(
    { error },
    { status },
  );

export async function POST(req: Request) {
  const { userId } = await auth();

  if (!userId) {
    return fail("unauthorized", 401);
  }
  if (discordRequired() && !await discordIdFor(userId)) return fail("discord_required", 403);

  const declaration = await requestJson(req);
  if (!validParticipationDeclaration(declaration)) {
    return fail("participation_declaration_required", 400);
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

  const requestedAt = new Date();
  const updated =
    await db.player.updateMany({
      where: {
        id: player.id,
        verificationStatus: { in: ["NOT_SUBMITTED", "REJECTED"] },
      },
      data: {
        participationAgeBand: declaration.ageBand,
        participationPolicyVersion: declaration.policyVersion,
        participationAcceptedAt: new Date(),
        guardianReviewedAt: null,
        guardianReviewedById: null,
        verificationStatus:
          "PENDING",

        verificationRequestedAt:
          requestedAt,

        // Se o jogador foi rejeitado anteriormente
        // e está reenviando, limpamos o motivo antigo.
        verificationRejectionReason:
          null,
      },
    });

  if (!updated.count) return fail("already_pending_or_approved", 409);

  return Response.json({
    ok: true,
    verificationStatus:
      "PENDING",
    verificationRequestedAt:
      requestedAt,
  });
}
