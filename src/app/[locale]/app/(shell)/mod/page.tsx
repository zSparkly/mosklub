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
}: {
  params: Promise<{
    locale: string;
  }>;
}) {
  const { locale } = await params;

  const me = await getMe();

  if (!isMod(me)) {
    return redirect({
      href: "/app",
      locale,
    });
  }

  const [queue, verifications] =
    await Promise.all([
      modQueue(db),
      pendingVerifications(db),
    ]);

  return (
    <ModView
      {...queue}
      canInvalidate={me?.role === "ADMIN" || me?.role === "OWNER"}
      verifications={verifications}
    />
  );
}
