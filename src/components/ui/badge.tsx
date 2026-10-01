import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border-border/75 text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",

        // Tinted pills, carried over from the retired kit rather than dropped:
        // the four variants above are all solid fills or a bare outline, and a
        // public page that labels an ETA, a game name or a trust mark needs a
        // quiet tinted chip instead. Without them each call site hand-rolled
        // three utilities for colour and two for shape, which is how the old
        // codebase ended up with rival crimsons. Tone is never the only signal
        // — every one of these renders a word, and most an icon as well.
        brand:
          "rounded-pill border-brand-500/40 bg-brand-500/15 px-2.5 py-1 text-brand-300",
        cyan: "rounded-pill border-accent-400/35 bg-accent-400/10 px-2.5 py-1 text-accent-300",
        success:
          "rounded-pill border-success/35 bg-success/15 px-2.5 py-1 text-success",
        warning:
          "rounded-pill border-warning/40 bg-warning/15 px-2.5 py-1 text-warning",
        info: "rounded-pill border-info/35 bg-info/15 px-2.5 py-1 text-info",
        danger:
          "rounded-pill border-danger/40 bg-danger/15 px-2.5 py-1 text-danger",
        neutral:
          "rounded-pill border-line bg-white/5 px-2.5 py-1 text-ink-muted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
