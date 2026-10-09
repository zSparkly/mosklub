import {describe,it,expect} from "vitest";
import {validRoles,toggleRole} from "./player-roles";
describe("player roles",()=>{
  it("accepts one or two roles, with FLEX exclusive",()=>{
    expect(validRoles(["TANK","SUP"])).toBe(true);
    expect(validRoles(["FLEX"])).toBe(true);
    for (const roles of [[],["FLEX","DPS"],["SUP","SUP"],["TANK","DPS","SUP"],["INVALID"]]) expect(validRoles(roles)).toBe(false);
  });
  it("clears other roles for FLEX and limits selection to two",()=>{
    expect(toggleRole(["TANK","DPS"],"FLEX")).toEqual(["FLEX"]);
    expect(toggleRole(["FLEX"],"SUP")).toEqual(["SUP"]);
    expect(toggleRole(["TANK","DPS"],"SUP")).toEqual(["TANK","DPS"]);
  });
});
