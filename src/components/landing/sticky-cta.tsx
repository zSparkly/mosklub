"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

import { Link } from "@/i18n/navigation";

/** Atalho no celular: aparece quando o CTA do hero sai da tela e some no bloco final. */
export function StickyCta({ label, note }: { label: string; note: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const zones = document.querySelectorAll(".mk-hero, .mk-final");
    if (zones.length === 0) return;
    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        setVisible(onScreen.size === 0);
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    zones.forEach((zone) => observer.observe(zone));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="mk-sticky-cta" data-visible={visible} aria-hidden={!visible}>
      <span>{note}</span>
      <Link href="/sign-up" tabIndex={visible ? undefined : -1}>
        {label}
        <ArrowRight aria-hidden />
      </Link>
    </div>
  );
}
