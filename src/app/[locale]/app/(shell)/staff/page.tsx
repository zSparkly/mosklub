import { notFound } from "next/navigation";
import { getMe } from "@/lib/db/me";
import { db } from "@/lib/db/client";
import { StaffManager } from "@/components/match/staff-manager";
export const dynamic = "force-dynamic";
export default async function Page() {
  const me = await getMe();
  if (me?.role !== "OWNER") notFound();
  const rows = await db.player.findMany({ where: { isBot: false }, select: { id: true, nickname: true, mosklubId: true, role: true }, orderBy: { nickname: "asc" }, take: 200 });
  return <StaffManager rows={rows} />;
}
