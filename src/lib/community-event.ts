// One switch disables the surprise; it also expires automatically in Brasília time.
export const COMMUNITY_EVENT = {
  enabled: false,
  id: "demonzed-birthday-2026-10-09",
  expiresAt: "2026-10-10T03:00:00Z",
  repeatAfterMs: 15 * 60 * 1000,
  image: "/events/demonzed-birthday.png",
} as const;

export function communityEventActive(now = Date.now()) {
  return COMMUNITY_EVENT.enabled && now < Date.parse(COMMUNITY_EVENT.expiresAt);
}
