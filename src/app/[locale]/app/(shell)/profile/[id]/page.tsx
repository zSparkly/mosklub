"use client";

import { use } from "react";

import { ProfileView } from "@/components/match/profile-view";
import { useDemo } from "@/stores/demo-store";

export default function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const s = useDemo((d) => d.s);
  return <ProfileView s={s} id={decodeURIComponent(id)} />;
}
