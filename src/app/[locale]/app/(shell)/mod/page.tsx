import { ModView } from "@/components/match/mod-view";
import { redirect } from "@/i18n/navigation";
import { db } from "@/lib/db/client";
import { getMe, isMod } from "@/lib/db/me";
import {
  modQueue,
  pendingVerifications,
} from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ModPage({
  params,
  searchParams,
}: {
  params: Promise<{
    locale: string;
  }>;
  searchParams: Promise<{ page?: string; tab?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const initialBucket = ["ALL", "COMPLETED", "CANCELLED", "INVALIDATED", "UNDER_REVIEW", "PLAYERS"].includes(query.tab ?? "") ? query.tab! : "VERIFICATIONS";
  const status = (["ALL", "COMPLETED", "CANCELLED", "INVALIDATED", "UNDER_REVIEW"].includes(initialBucket) ? initialBucket : "ALL") as "ALL" | "COMPLETED" | "CANCELLED" | "INVALIDATED" | "UNDER_REVIEW";

  const me = await getMe();

  if (!isMod(me)) {
    return redirect({
      href: "/app",
      locale,
    });
  }

  const [queue, verifications] =
    await Promise.all([
      modQueue(db, Number(query.page ?? 1), status),
      pendingVerifications(db),
    ]);

  return (
    <ModView
      key={`${initialBucket}:${queue.pagination.page}`}
      initialBucket={initialBucket as "ALL" | "COMPLETED" | "CANCELLED" | "INVALIDATED" | "UNDER_REVIEW" | "PLAYERS" | "VERIFICATIONS"}
      {...queue}
      canInvalidate={me?.role === "ADMIN" || me?.role === "OWNER"}
      verifications={verifications}
    />
  );
}
