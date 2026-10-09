import {HEROES,heroImg,heroName} from "@/lib/game-data";
import catalog from "../../public/lord-icons/catalog.json";

export const PROFILE_HEROES = [
  ...catalog,
  ...HEROES.filter(hero=>!catalog.some(icon=>icon.slug===hero.slug)).map(hero=>({...hero,image:heroImg(hero.slug)})),
];
export const lordImg = (slug:string) => PROFILE_HEROES.find(hero=>hero.slug===slug)?.image ?? heroImg(slug);
export const profileHeroName = (slug:string) => PROFILE_HEROES.find(hero=>hero.slug===slug)?.name ?? heroName(slug);
