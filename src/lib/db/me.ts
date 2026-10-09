import { auth } from "@clerk/nextjs/server";
import { db } from "./client";

export async function getMe() {
  const { userId } = await auth();
  return userId
    ? db.player.findUnique({
        where: { clerkId: userId },
      })
    : null;
}

export const isMod = (
  p: { role: string } | null,
) =>
  p?.role === "OWNER" ||
  p?.role === "MOD" ||
  p?.role === "ADMIN";
