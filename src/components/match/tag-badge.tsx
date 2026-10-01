import type { Tag } from "@/lib/sim/types";
import { cn } from "@/lib/utils";

const STYLE: Record<Tag, string> = {
  PRO: "border-primary/60 bg-primary/15 text-brand-300",
  MSK: "border-chrome-muted/50 bg-white/10 text-foreground",
};

export function TagBadge({ tag, className }: { tag: Tag; className?: string }) {
  return (
    <span
      className={cn(
        "hud-frame-sm inline-flex items-center border px-1.5 py-px font-display text-[10px] font-bold italic tracking-wider",
        STYLE[tag],
        className,
      )}
    >
      {tag}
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
