"use client";
import { Moon, Flame } from "lucide-react";
import { useEffect, useState } from "react";
const KEY = "mosklub-brand";
export function ThemeSwitch() {
  const [moskete, setMoskete] = useState(false);
  useEffect(() => {
    try {
      document.documentElement.dataset.brand = localStorage.getItem(KEY) === "moskete" ? "moskete" : "moska";
    } catch { /* Keep the default theme when storage is unavailable. */ }
    const sync = () => setMoskete(document.documentElement.dataset.brand === "moskete");
    sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key !== KEY) return;
      document.documentElement.dataset.brand = event.newValue === "moskete" ? "moskete" : "moska";
      sync();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  function toggle() {
    const next = moskete ? "moska" : "moskete";
    document.documentElement.dataset.brand = next;
    setMoskete(next === "moskete");
    try { localStorage.setItem(KEY, next); } catch { /* Optional persistence. */ }
  }
  return <button type="button" onClick={toggle} aria-pressed={moskete}
    aria-label={moskete ? "Ativar tema Moska" : "Ativar tema Moskete"}
    title={moskete ? "Voltar ao Moska" : "Experimentar Moskete"}
    className="mk-theme-switch fixed right-4 bottom-5 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-primary/40 bg-card/95 px-3 text-xs font-semibold text-foreground shadow-lg backdrop-blur transition hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
    {moskete ? <Flame className="size-4" /> : <Moon className="size-4" />}{moskete ? "Moska" : "Moskete"}
  </button>;
}
