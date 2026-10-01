import { cn } from "@/lib/utils";

/**
 * Placeholder held while content loads.
 *
 * `aria-hidden` is not in the upstream shadcn component and is added here: a
 * skeleton is a picture of content that is not there yet, so announcing it
 * gives a screen reader a shape to read and nothing to say. The surrounding
 * region carries `aria-busy` instead, which is the part worth hearing.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn("bg-accent animate-pulse rounded-md", className)}
      {...props}
    />
  );
}

export { Skeleton };
