"use client";

import { useRef, useState } from "react";
import { Loader2, UserCheck, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export function PlayerFriendButton({ playerId, initialRelationship }: {
  playerId: string;
  initialRelationship?: "FRIENDS" | "OUTGOING" | "INCOMING";
}) {
  const t = useTranslations("friends");
  const p = useTranslations("players");
  const [relationship, setRelationship] = useState(initialRelationship);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const sending = useRef(false);

  async function send() {
    if (sending.current || relationship) return;
    sending.current = true;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/friends/requests", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      });
      const data = await response.json();
      if (response.ok || data.error === "request_already_sent") setRelationship("OUTGOING");
      else if (data.error === "already_friends") setRelationship("FRIENDS");
      else if (data.error === "incoming_request_exists") setRelationship("INCOMING");
      else throw new Error("request_failed");
      window.dispatchEvent(new Event("friends-updated"));
    } catch {
      setError(true);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  if (relationship === "INCOMING") return (
    <Button asChild size="sm" variant="outline" className="h-9">
      <Link href="/app/friends"><UserCheck className="size-4" aria-hidden />{p("viewRequest")}</Link>
    </Button>
  );

  return <div className="min-w-0">
    <Button size="sm" variant="outline" className="h-9 gap-1.5" disabled={busy || !!relationship} onClick={() => void send()}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : relationship ? <UserCheck className="size-4" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
      {relationship === "FRIENDS" ? t("actions.friends") : relationship === "OUTGOING" ? t("actions.sent") : p("addFriend")}
    </Button>
    {error && <p role="alert" className="mt-1 max-w-48 text-xs text-destructive">{t("errors.action")}</p>}
  </div>;
}
