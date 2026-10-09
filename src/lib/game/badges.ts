import type {Tag} from "./types";
export const BADGES: Tag[] = ["BETA_TESTER", "MSK", "PRO"];
export const badgeLabel = (tag:Tag) => tag === "BETA_TESTER" ? "Beta tester" : tag;
export const ownedBadges = (tags:readonly string[]) => BADGES.filter(tag=>tags.includes(tag));
export const displayedBadge = (tags:readonly string[],selected:unknown):Tag|null => BADGES.find(tag=>tag===selected&&tags.includes(tag))??null;
