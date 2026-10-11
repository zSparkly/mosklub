export const SOCIAL_KEYS = ["twitter", "instagram", "twitch", "website"] as const;
export type SocialLinks = Partial<Record<typeof SOCIAL_KEYS[number], string>>;
export function parseSocialLinks(value: unknown): SocialLinks | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const links: SocialLinks = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!SOCIAL_KEYS.includes(key as typeof SOCIAL_KEYS[number]) || typeof raw !== "string" || raw.length > 500 || /[\u0000-\u0020\u007f]/.test(raw.trim())) return null;
    if (!raw.trim()) continue;
    try {
      const u = new URL(raw.trim());
      if (u.protocol !== "https:" || u.username || u.password || u.port || !u.hostname.includes(".") || /^[\d.]+$/.test(u.hostname) || u.hostname.includes(":") || /\.(local|localhost|internal)$/.test(u.hostname)) return null;
      const allowed: Record<string,string[]> = {twitter:["x.com","www.x.com","twitter.com","www.twitter.com"],instagram:["instagram.com","www.instagram.com"],twitch:["twitch.tv","www.twitch.tv"]};
      if (key !== "website" && !allowed[key].includes(u.hostname)) return null;
      links[key as typeof SOCIAL_KEYS[number]] = u.href;
    } catch { return null; }
  }
  return links;
}
