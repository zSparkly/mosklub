import { auth } from "@clerk/nextjs/server";
import { requestJson } from "@/lib/request-json";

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

export async function PATCH(
  req: Request,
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
    "action" in body &&
    typeof body.action ===
      "string"
      ? body.action
      : "";

  if (
    action !== "accept" &&
    action !== "reject"
  ) {
    return fail(
      "invalid_action",
      400,
    );
  }

  const friendship =
    await db.friendship.findUnique({
      where: {
        id: friendshipId,
      },

      select: {
        id: true,
        userAId: true,
        userBId: true,
        requestedById: true,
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

  // Quem enviou a solicitação
  // não pode aceitá-la nem
  // recusá-la em nome do outro.
  if (
    friendship.requestedById ===
    me.id
  ) {
    return fail(
      "not_recipient",
      403,
    );
  }

  if (
    friendship.status !==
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
    await db.friendship.delete({
      where: {
        id: friendship.id,
      },
    });

    return Response.json({
      ok: true,
      action:
        "REJECTED",
    });
  }

  await db.friendship.update({
    where: {
      id: friendship.id,
    },

    data: {
      status:
        "ACCEPTED",
    },
  });

  return Response.json({
    ok: true,
    action:
      "ACCEPTED",
    relationship:
      "FRIENDS",
  });
}
