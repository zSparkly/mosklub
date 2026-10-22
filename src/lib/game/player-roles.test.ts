import {describe,it,expect} from "vitest";
import {validRoles,toggleRole} from "./player-roles";
describe("player roles",()=>{
  it("requires explicit new specializations and rejects legacy broad roles",()=>{
    expect(validRoles(["MAIN_TANK","SUP"])).toBe(true);
    expect(validRoles(["FLEX_DPS"])).toBe(true);
    for (const roles of [[],["FLEX"],["DPS"],["TANK"],["SUP","SUP"],["INVALID"]]) expect(validRoles(roles)).toBe(false);
  });
  it("allows explicit multiple roles and deselection without opting into another",()=>{
    expect(toggleRole(["MAIN_TANK","FLEX_DPS"],"SUP")).toEqual(["MAIN_TANK","FLEX_DPS","SUP"]);
    expect(toggleRole(["FLEX"],"SUP")).toEqual(["SUP"]);
    expect(toggleRole(["SUP"],"SUP")).toEqual([]);
  });
});
