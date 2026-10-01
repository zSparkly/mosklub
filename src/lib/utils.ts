import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** `twMerge` deixa o `className` de fora sobrescrever as classes da variante. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
