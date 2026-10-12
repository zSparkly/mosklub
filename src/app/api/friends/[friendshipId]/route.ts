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

export async function PATCH(req:Request,{params}:{params:Promise<{friendshipId:string}>}) {
  if(!(await auth()).userId)return fail("unauthorized",401);
  const me=await getMe();if(!me)return fail("player_not_found",404);
  const body=await req.json().catch(()=>null);
  if(typeof body?.favorite!=="boolean")return fail("invalid_request",400);
  const {friendshipId}=await params;
  const date=body.favorite?new Date():null;
  const changed=await db.$executeRaw`UPDATE "Friendship" SET "userAFavoriteAt"=CASE WHEN "userAId"=${me.id} THEN ${date} ELSE "userAFavoriteAt" END, "userBFavoriteAt"=CASE WHEN "userBId"=${me.id} THEN ${date} ELSE "userBFavoriteAt" END WHERE "id"=${friendshipId} AND "status"='ACCEPTED' AND ("userAId"=${me.id} OR "userBId"=${me.id})`;
  return changed?Response.json({favoriteAt:date}):fail("not_found",404);
}

export async function DELETE(
  _req: Request,
  {
    params,
  }: {
    params: Promise<{
      friendshipId: string;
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

  const me =
    await getMe();

  if (!me) {
    return fail(
      "player_not_found",
      404,
    );
  }

  const {
    friendshipId,
  } = await params;

  const friendship =
    await db.friendship.findUnique({
      where: {
        id: friendshipId,
      },

      select: {
        id: true,
        userAId: true,
        userBId: true,
        status: true,
      },
    });

  if (!friendship) {
    return fail(
      "not_found",
      404,
    );
  }

  const isParticipant =
    friendship.userAId ===
      me.id ||
    friendship.userBId ===
      me.id;

  if (!isParticipant) {
    return fail(
      "forbidden",
      403,
    );
  }

  if (
    friendship.status !==
    "ACCEPTED"
  ) {
    return fail(
      "not_friends",
      409,
    );
  }

  await db.friendship.delete({
    where: {
      id: friendship.id,
    },
  });

  return Response.json({
    ok: true,
    relationship: "NONE",
  });
}
