import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import type { MatchStatus } from "@/lib/game/types";
import { cn } from "@/lib/utils";

const TONE: Record<MatchStatus, string> = {
  READY_CHECK: "text-warning",
  MAP_VETO: "text-warning",
  LOBBY_CREATING: "text-info",
  IN_PROGRESS: "text-accent-400",
  CANCELLED: "text-ink-muted",
  COMPLETED: "text-success",
  UNDER_REVIEW: "text-warning",
  INVALIDATED: "text-danger",
};

const HOLLOW = new Set<MatchStatus>(["CANCELLED", "INVALIDATED", "UNDER_REVIEW"]);

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const t = useTranslations("dashboard.status");
  return (
    <Badge variant="outline" className={cn("gap-1.5 border-current/25", TONE[status])}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", HOLLOW.has(status) ? "ring-1 ring-current" : "bg-current")} />
      {t(status)}
    </Badge>
  );
}
