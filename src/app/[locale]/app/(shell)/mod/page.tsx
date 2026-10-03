import { ModView } from "@/components/match/mod-view";
import { redirect } from "@/i18n/navigation";
import { db } from "@/lib/db/client";
import { getMe, isMod } from "@/lib/db/me";
import { modQueue } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function ModPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isMod(await getMe())) return redirect({ href: "/app", locale });
  return <ModView {...await modQueue(db)} />;
}
