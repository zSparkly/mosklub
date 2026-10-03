/** FNV-1a 32 bits. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (const c of s) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Número em [0,1) derivado só das partes: mesmo input, mesmo número (base do tick idempotente). */
export const rand = (...parts: (string | number)[]) => hash(parts.join("|")) / 2 ** 32;
