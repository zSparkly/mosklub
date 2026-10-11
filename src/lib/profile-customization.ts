import { PROFILE_HEROES as HEROES } from "@/lib/profile-heroes";
import { parseSocialLinks } from "./profile-socials";
export function validProfilePatch(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v=value as Record<string,unknown>;
  if (!["nickname","favoriteHeroes","avatar","banner","bio","socialLinks"].some(key=>Object.hasOwn(v,key))) return false;
  if (Object.hasOwn(v,"socialLinks") && !parseSocialLinks(v.socialLinks)) return false;
  if (Object.hasOwn(v,"bio") && (typeof v.bio !== "string" || v.bio.length > 500 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v.bio))) return false;
  return validProfileDetails({nickname:Object.hasOwn(v,"nickname")?v.nickname:"valid",favoriteHeroes:Object.hasOwn(v,"favoriteHeroes")?v.favoriteHeroes:["loki","thor","hela"]});
}

export function validProfileDetails(value: unknown): value is {nickname: string; favoriteHeroes: string[]} {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.nickname === "string" && v.nickname.trim().length >= 2 && v.nickname.trim().length <= 24
    && !/[\u0000-\u001f\u007f]/.test(v.nickname)
    && Array.isArray(v.favoriteHeroes) && v.favoriteHeroes.length <= 3
    && new Set(v.favoriteHeroes).size === v.favoriteHeroes.length
    && v.favoriteHeroes.every(h => typeof h === "string" && HEROES.some(hero => hero.slug === h));
}
