import type { ReactNode } from "react";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/logo";

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <Image src="/brand/moska-banner.jpg" alt="" fill priority className="mk-logo-moska object-cover opacity-25" />
      <Image src="/brand/moskete-logo.png" alt="" fill className="mk-logo-moskete object-contain opacity-25" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/80 to-background" />
      <div className="relative flex flex-col items-center gap-6">
        <Link href="/">
          <Logo size={48} />
        </Link>
        {children}
      </div>
    </main>
  );
}
