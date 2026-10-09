import type { Tag } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import {badgeLabel} from "@/lib/game/badges";

const STYLE: Record<Tag, string> = {
  PRO: "border-primary/60 bg-primary/15 text-brand-300",
  MSK: "border-chrome-muted/50 bg-white/10 text-foreground",
  BETA_TESTER: "border-amber-400/60 bg-amber-400/15 text-amber-300",
};

export function TagBadge({ tag, className }: { tag: Tag; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[4px] border px-1.5 py-px font-display text-[10px] font-bold tracking-wider",
        STYLE[tag],
        className,
      )}
    >
      {badgeLabel(tag)}
    </span>
  );
}

export function TagList({ tags }: { tags: Tag[] }) {
  if (!tags.length) return null;
  return (
    <span className="inline-flex gap-1">
      {tags.map((t) => (
        <TagBadge key={t} tag={t} />
      ))}
    </span>
  );
}
