import {describe,it,expect} from "vitest";
import {validProfileDetails} from "./profile-customization";
const details={nickname:"Sparkly",favoriteHeroes:["loki","thor","hela"]};
describe("profile customization",()=> {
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
