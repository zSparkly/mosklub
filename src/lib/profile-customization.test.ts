import {describe,it,expect} from "vitest";
import { existsSync } from "node:fs";
import { lordImg, profileHeroName } from "./profile-heroes";
import {validProfileDetails} from "./profile-customization";
import {communityEventActive,COMMUNITY_EVENT} from "./community-event";
const details={nickname:"Sparkly",favoriteHeroes:["loki","thor","hela"]};
describe("temporary community surprise",()=>{
  it("expires at midnight Brasília time",()=>{
    expect(COMMUNITY_EVENT.expiresAt).toBe("2026-10-10T03:00:00Z");
    expect(communityEventActive(Date.parse("2026-10-10T02:59:59Z"))).toBe(COMMUNITY_EVENT.enabled);
    expect(communityEventActive(Date.parse("2026-10-10T03:00:00Z"))).toBe(false);
  });
});
describe("profile customization",()=> {
  it("resolves Hulk variants to existing Lord icons",()=>{
    for(const slug of ["monster-hulk","hero-hulk"]) {
      expect(lordImg(slug)).toBe(`/lord-icons/${slug}.webp`);
      expect(existsSync(`public${lordImg(slug)}`)).toBe(true);
      expect(profileHeroName(slug)).not.toBe(slug);
    }
  });
  it("accepts three distinct favorite heroes and a nickname",()=>expect(validProfileDetails(details)).toBe(true));
  it("rejects more than three favorites",()=>expect(validProfileDetails({...details,favoriteHeroes:[...details.favoriteHeroes,"magik"]})).toBe(false));
  it("allows zero, one or two favorites",()=>{for(const favoriteHeroes of [[],["loki"],["loki","thor"]]) expect(validProfileDetails({...details,favoriteHeroes})).toBe(true);});
  it("rejects duplicate favorites",()=>expect(validProfileDetails({...details,favoriteHeroes:["loki","loki","thor"]})).toBe(false));
  it("rejects unknown heroes",()=>expect(validProfileDetails({...details,favoriteHeroes:["loki","thor","fake"]})).toBe(false));
  it("rejects short, long and control-character nicknames",()=> {
    for(const nickname of [" ","a","a".repeat(25),"ab\ncd"]) expect(validProfileDetails({...details,nickname})).toBe(false);
  });
  it("rejects missing and malformed bodies",()=> {
    for(const body of [null,{},[],{...details,favoriteHeroes:"loki"}]) expect(validProfileDetails(body)).toBe(false);
  });
});
