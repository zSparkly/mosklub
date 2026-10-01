import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Faixa de métricas do topo (ATIVAS 1 | HISTÓRICO 0 | TOTAL 1), igual à do template. */
export function MetricsStrip({ items }: { items: { label: string; value: string | number; icon: LucideIcon; tone?: string }[] }) {
  return (
    <dl className="border-border/70 bg-card/35 flex w-fit max-w-full overflow-hidden rounded-lg border">
      {items.map(({ label, value, icon: Icon, tone }, index) => (
        <div
          key={label}
          className={cn(
            "flex min-w-0 items-center justify-center gap-1.5 px-2 py-2 @sm/main:min-w-28 @sm/main:gap-2 @sm/main:px-3",
            index > 0 && "border-border/60 border-l",
          )}
        >
          <Icon className={cn("hidden size-3.5 shrink-0 @sm/main:block", tone ?? "text-ink-muted")} strokeWidth={1.75} aria-hidden />
          <dt className="text-muted-foreground truncate text-[10px] font-medium tracking-wide uppercase">{label}</dt>
          <dd className="text-lg leading-6 font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
