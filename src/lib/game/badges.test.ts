import {describe,it,expect} from "vitest";
import {ownedBadges,displayedBadge} from "./badges";
import {parsePlayerPatch} from "./mod";
describe("earned badges",()=> {
  it("keeps NOVATO and unknown tags outside the collection",()=>expect(ownedBadges(["NOVATO","MSK","FAKE","BETA_TESTER"])).toEqual(["BETA_TESTER","MSK"]));
  it("displays only the chosen earned badge",()=>expect(displayedBadge(["PRO","MSK"],"MSK")).toBe("MSK"));
  it("hides missing, revoked and unearned selections",()=>{for(const selection of [null,"PRO","NOVATO","FAKE"])expect(displayedBadge(["MSK"],selection)).toBeNull();});
  it("allows moderators to grant Beta tester",()=>expect(parsePlayerPatch({tags:["BETA_TESTER","MSK","NOVATO"]}).tags).toEqual(["BETA_TESTER","MSK"]));
});
