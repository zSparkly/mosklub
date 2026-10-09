import Image from "next/image";
import { cn } from "@/lib/utils";

export function Logo({ size = 36, withText = true, className }: { size?: number; withText?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/brand/moska-logo.jpg"
        alt="mosKa"
        width={size}
        height={size}
        className="mk-logo-moska rounded-md"
        priority
      />
      <Image src="/brand/moskete-logo.png" alt="Moskete" width={size} height={size} className="mk-logo-moskete rounded-md object-contain" />
      {withText ? (
        <span className="text-foreground font-brand text-xl font-bold italic tracking-tight" style={{ fontSize: size * 0.6 }}>
          mosKlub
        </span>
      ) : null}
    </span>
  );
}
