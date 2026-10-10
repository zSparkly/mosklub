import { auth } from "@clerk/nextjs/server";
import { requestJson } from "@/lib/request-json";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db/client";
import { getMe, isMod } from "@/lib/db/me";
import { PARTICIPATION_POLICY_VERSION } from "@/lib/eligibility";
import {
  RANKS,
  rankScore,
  type RankSlug,
} from "@/lib/game-data";

const fail = (
  error: string,
  status: number,
) =>
  Response.json(
    { error },
    { status },
  );

function isRankSlug(
  value: unknown,
): value is RankSlug {
  return (
    typeof value === "string" &&
    RANKS.some(
      (rank) =>
        rank.slug === value,
    )
  );
}

export async function PATCH(
  req: Request,
  {
    params,
  }: {
    params: Promise<{
      playerId: string;
    }>;
  },
) {
  const { userId } =
    await auth();

  if (!userId) {
    return fail(
      "unauthorized",
      401,
    );
  }

  const moderator =
    await getMe();

  if (
    !moderator ||
    !isMod(moderator)
  ) {
    return fail(
      "forbidden",
      403,
    );
  }

  const { playerId } =
    await params;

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

  const action =
    typeof body.action ===
    "string"
      ? body.action
      : "";

  const player =
    await db.player.findUnique({
      where: {
        id: playerId,
      },
      select: {
        id: true,
        verificationStatus: true,
        participationAgeBand: true,
        participationAcceptedAt: true,
        participationPolicyVersion: true,
      },
    });

  if (!player) {
    return fail(
      "not_found",
      404,
    );
  }

  if (
    player.verificationStatus !==
    "PENDING"
  ) {
    return fail(
      "not_pending",
      409,
    );
  }

  if (
    action === "reject"
  ) {
    const reason =
      typeof body.reason ===
      "string"
        ? body.reason.trim()
        : "";

    if (!reason) {
      return fail(
        "reason_required",
        400,
      );
    }

    await db.player.update({
      where: {
        id: player.id,
      },
      data: {
        verificationStatus:
          "REJECTED",

        verificationRejectionReason:
          reason,

        verifiedAt:
          null,

        verifiedById:
          null,
      },
    });

    return Response.json({
      ok: true,
      status:
        "REJECTED",
    });
  }

  if (
    action !== "approve"
  ) {
    return fail(
      "invalid_action",
      400,
    );
  }

  const name =
    typeof body.name ===
    "string"
      ? body.name.trim()
      : "";

  if (!player.participationAcceptedAt ||
      player.participationPolicyVersion !== PARTICIPATION_POLICY_VERSION ||
      !["16_17", "18_PLUS"].includes(player.participationAgeBand ?? "")) {
    return fail("participation_declaration_required", 409);
  }
  if (player.participationAgeBand === "16_17" && body.guardianAuthorizationReviewed !== true) {
    return fail("guardian_review_required", 400);
  }

  const mrId =
    typeof body.mrId ===
    "string"
      ? body.mrId.trim()
      : "";

  const rank =
    body.rank;

  if (
    !name ||
    name.length > 100
  ) {
    return fail(
      "invalid_name",
      400,
    );
  }

  if (
    !/^\d{6,12}$/.test(
      mrId,
    )
  ) {
    return fail(
      "invalid_mr_id",
      400,
    );
  }

  if (
    !isRankSlug(rank)
  ) {
    return fail(
      "invalid_rank",
      400,
    );
  }

  try {
    await db.player.update({
      where: {
        id: player.id,
      },
      data: {
        name,
        mrId,
        guardianReviewedAt: player.participationAgeBand === "16_17" ? new Date() : null,
        guardianReviewedById: player.participationAgeBand === "16_17" ? moderator.id : null,

        rank,
        rankScore:
          rankScore(rank),

        rankSource:
          "manual",

        verificationStatus:
          "APPROVED",

        verificationRequestedAt:
          null,

        verificationRejectionReason:
          null,

        verifiedAt:
          new Date(),

        verifiedById:
          moderator.id,
      },
    });
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target =
        String(
          error.meta?.target ??
            "",
        );

      if (
        target.includes(
          "mrId",
        )
      ) {
        return fail(
          "mr_id_taken",
          409,
        );
      }
    }

    throw error;
  }

  return Response.json({
    ok: true,
    status:
      "APPROVED",
  });
}
