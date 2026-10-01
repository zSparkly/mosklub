"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

export type FaqItem = { q: string; a: string };

/** Acordeão de uma aberta por vez, com altura animada via grid-template-rows 0fr→1fr. */
export function FaqAccordion({
  items,
  defaultOpen = null,
  itemClassName = "glass-soft border border-line",
}: {
  items: FaqItem[];
  defaultOpen?: number | null;
  itemClassName?: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpen);

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.q}
            className={[
              "overflow-hidden rounded-card transition-colors duration-200",
              itemClassName,
              isOpen ? "border-brand-500/45 shadow-[0_0_26px_-12px_rgba(224,0,0,.7)]" : "",
            ].join(" ")}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-display text-[clamp(14px,1.5vw,16px)] font-semibold text-white"
            >
              {item.q}
              <ChevronDown
                aria-hidden
                className={[
                  "h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none",
                  isOpen ? "rotate-180 text-brand-300" : "text-ink-faint",
                ].join(" ")}
              />
            </button>
            <div
              className={[
                "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              ].join(" ")}
            >
              <div className="overflow-hidden">
                <p className="max-w-3xl px-5 pb-5 text-sm leading-6 text-ink-muted">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
