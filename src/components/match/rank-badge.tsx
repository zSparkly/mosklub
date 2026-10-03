import Image from "next/image";
import { rankImg, rankLabel, type RankSlug } from "@/lib/game-data";
import { cn } from "@/lib/utils";

export function RankBadge({ rank, size = 22, showLabel = false, className }: { rank: RankSlug; size?: number; showLabel?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} title={rankLabel(rank)}>
      <Image src={rankImg(rank)} alt={rankLabel(rank)} width={size} height={size} />
      {showLabel ? <span className="text-xs text-muted-foreground">{rankLabel(rank)}</span> : null}
    </span>
  );
}
