import { auth } from "@clerk/nextjs/server";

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

type RelationshipState =
  | "NONE"
  | "PENDING_OUTGOING"
  | "PENDING_INCOMING"
  | "FRIENDS";

export async function GET(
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

  const url =
    new URL(req.url);

  const query =
    url.searchParams
      .get("q")
      ?.trim() ?? "";

  if (
    query.length < 2
  ) {
    return Response.json({
      players: [],
    });
  }

  if (
    query.length > 100
  ) {
    return fail(
      "query_too_long",
      400,
    );
  }

  const players =
    await db.player.findMany({
      where: {
        id: {
          not: me.id,
        },

        isBot: false,

        verificationStatus:
          "APPROVED",

        OR: [
          {
            name: {
              contains:
                query,

              mode:
                "insensitive",
            },
          },

          {
            nickname: {
              contains:
                query,

              mode:
                "insensitive",
            },
          },

          {
            mosklubId: {
              contains:
                query,

              mode:
                "insensitive",
            },
          },
        ],
      },

      select: {
        id: true,
        mosklubId: true,

        name: true,
        nickname: true,

        rank: true,
        playRole: true,
        tags: true,
      },

      orderBy: [
        {
          name: "asc",
        },

        {
          nickname: "asc",
        },
      ],

      take: 20,
    });

  if (
    players.length === 0
  ) {
    return Response.json({
      players: [],
    });
  }

  const playerIds =
    players.map(
      (player) =>
        player.id,
    );

  const friendships =
    await db.friendship.findMany({
      where: {
        OR: [
          {
            userAId:
              me.id,

            userBId: {
              in:
                playerIds,
            },
          },

          {
            userBId:
              me.id,

            userAId: {
              in:
                playerIds,
            },
          },
        ],
      },

      select: {
        userAId: true,
        userBId: true,
        requestedById: true,
        status: true,
      },
    });

  const relationshipByPlayer =
    new Map<
      string,
      RelationshipState
    >();

  for (
    const friendship
    of friendships
  ) {
    const otherId =
      friendship.userAId ===
      me.id
        ? friendship.userBId
        : friendship.userAId;

    let relationship:
      RelationshipState;

    if (
      friendship.status ===
      "ACCEPTED"
    ) {
      relationship =
        "FRIENDS";
    } else if (
      friendship.requestedById ===
      me.id
    ) {
      relationship =
        "PENDING_OUTGOING";
    } else {
      relationship =
        "PENDING_INCOMING";
    }

    relationshipByPlayer.set(
      otherId,
      relationship,
    );
  }

  return Response.json({
    players:
      players.map(
        (player) => ({
          ...player,

          relationship:
            relationshipByPlayer.get(
              player.id,
            ) ??
            "NONE",
        }),
      ),
  });
}