import { auth } from "@clerk/nextjs/server";
import { requestJson } from "@/lib/request-json";
import { Prisma } from "@prisma/client";

import { db } from "@/lib/db/client";
import { getMe } from "@/lib/db/me";

const fail = (
  error: string,
  status: number,
) =>
  Response.json(
    { error },
    { status },
  );

const playerSelect = {
  id: true,
  mosklubId: true,
  name: true,
  nickname: true,
  rank: true,
  playRole: true,
  tags: true,
} as const;

export async function GET() {
  const { userId } =
    await auth();

  if (!userId) {
    return fail(
      "unauthorized",
      401,
    );
  }

  const me =
    await getMe();

  if (!me) {
    return fail(
      "player_not_found",
      404,
    );
  }

  const requests =
    await db.friendship.findMany({
      where: {
        status: "PENDING",

        OR: [
          {
            userAId: me.id,
          },

          {
            userBId: me.id,
          },
        ],
      },

      select: {
        id: true,
        requestedById: true,
        createdAt: true,

        userA: {
          select:
            playerSelect,
        },

        userB: {
          select:
            playerSelect,
        },
      },

      orderBy: {
        createdAt: "desc",
      },
    });

  const normalized =
    requests.map(
      (request) => {
        const other =
          request.userA.id ===
          me.id
            ? request.userB
            : request.userA;

        return {
          friendshipId:
            request.id,

          player: other,

          createdAt:
            request.createdAt,

          direction:
            request.requestedById ===
            me.id
              ? "OUTGOING"
              : "INCOMING",
        };
      },
    );

  return Response.json({
    incoming:
      normalized.filter(
        (request) =>
          request.direction ===
          "INCOMING",
      ),

    outgoing:
      normalized.filter(
        (request) =>
          request.direction ===
          "OUTGOING",
      ),
  });
}

export async function POST(
  req: Request,
) {
  const { userId } =
    await auth();

  if (!userId) {
    return fail(
      "unauthorized",
      401,
    );
  }

  const me =
    await getMe();

  if (!me) {
    return fail(
      "player_not_found",
      404,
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

  const playerId =
    "playerId" in body &&
    typeof body.playerId ===
      "string"
      ? body.playerId.trim()
      : "";

  if (!playerId) {
    return fail(
      "player_id_required",
      400,
    );
  }

  if (
    playerId === me.id
  ) {
    return fail(
      "cannot_add_self",
      400,
    );
  }

  const target =
    await db.player.findUnique({
      where: {
        id: playerId,
      },

      select: {
        id: true,
        isBot: true,
        verificationStatus:
          true,
      },
    });

  if (!target) {
    return fail(
      "not_found",
      404,
    );
  }

  if (target.isBot) {
    return fail(
      "cannot_add_bot",
      400,
    );
  }

  if (
    target.verificationStatus !==
    "APPROVED"
  ) {
    return fail(
      "player_not_available",
      400,
    );
  }

  const [
    userAId,
    userBId,
  ] =
    me.id < target.id
      ? [
          me.id,
          target.id,
        ]
      : [
          target.id,
          me.id,
        ];

  const existing =
    await db.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
    });

  if (existing) {
    if (
      existing.status ===
      "ACCEPTED"
    ) {
      return fail(
        "already_friends",
        409,
      );
    }

    if (
      existing.requestedById ===
      me.id
    ) {
      return fail(
        "request_already_sent",
        409,
      );
    }

    return fail(
      "incoming_request_exists",
      409,
    );
  }

  try {
    const friendship =
      await db.friendship.create({
        data: {
          userAId,
          userBId,

          requestedById:
            me.id,

          status:
            "PENDING",
        },

        select: {
          id: true,
          status: true,
          requestedById:
            true,
          createdAt: true,
        },
      });

    return Response.json(
      {
        ok: true,

        friendship,

        relationship:
          "PENDING_OUTGOING",
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    if (
      error instanceof
        Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return fail(
        "friendship_exists",
        409,
      );
    }

    throw error;
  }
}
