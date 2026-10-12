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

  const friendships =
    await db.friendship.findMany({
      where: {
        status: "ACCEPTED",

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
        createdAt: true,
        updatedAt: true,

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
        updatedAt: "desc",
      },
    });

  const favorites = await db.$queryRaw<{id:string;favoriteAt:Date|null}[]>`SELECT "id", CASE WHEN "userAId"=${me.id} THEN "userAFavoriteAt" ELSE "userBFavoriteAt" END AS "favoriteAt" FROM "Friendship" WHERE "status"='ACCEPTED' AND ("userAId"=${me.id} OR "userBId"=${me.id})`;
  const favoriteById = new Map(favorites.map(f=>[f.id,f.favoriteAt]));
  const friends =
    friendships.map(
      (friendship) => {
        const player =
          friendship.userA.id ===
          me.id
            ? friendship.userB
            : friendship.userA;

        return {
          friendshipId:
            friendship.id,

          player,

          friendsSince:
            friendship.updatedAt,
          favoriteAt: favoriteById.get(friendship.id) ?? null,
        };
      },
    );

  return Response.json({
    friends,
  });
}
