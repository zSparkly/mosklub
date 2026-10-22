import {describe,it,expect} from "vitest";
import {assignRoles} from "./role-assignment";
import {splitTeams} from "./matchmaking";
import {roleGroup,PLAYER_ROLES} from "./player-roles";
import {findMatch} from "./queue";
const team=(roles:string[][])=>roles.map((playRoles,i)=>({id:`p${i}`,playRoles,mm:1100}));
describe("specialized compositions",()=>{
  it("builds ideal teams and respects only the selected roles",()=>{
    const players=team([["MAIN_TANK"],["OFF_TANK"],["HITSCAN_DPS"],["FLEX_DPS"],["SUP"],["SUP"]]);
    const roles=assignRoles(players)!;
    expect(roles).not.toBeNull();for(const p of players)expect(p.playRoles).toContain(roles[p.id]);
  });
  it("allows same-specialization tanks and DPS without sacrificing supports",()=>{
    for(const tank of ["MAIN_TANK","OFF_TANK"])for(const dps of ["HITSCAN_DPS","FLEX_DPS"]){
      const roles=assignRoles(team([[tank],[tank],[dps],[dps],["SUP"],["SUP"]]))!;
      expect(Object.values(roles).filter(r=>r===tank)).toHaveLength(2);
      expect(Object.values(roles).filter(r=>r==="SUP")).toHaveLength(2);
    }
  });
  it("never uses Flex DPS as Tank or Support, and refuses missing mandatory slots",()=>{
    for(const roles of [Array(6).fill(["FLEX_DPS"]),[["MAIN_TANK"],["OFF_TANK"],["HITSCAN_DPS"],["FLEX_DPS"],["FLEX_DPS"],["SUP"]],[["MAIN_TANK"],["HITSCAN_DPS"],["FLEX_DPS"],["SUP"],["SUP"],["SUP"]]])expect(assignRoles(team(roles))).toBeNull();
  });
  it("prefers mixed tank/DPS categories when all selected them",()=>{
    const roles=assignRoles(team(Array(6).fill(PLAYER_ROLES)))!;
    for(const role of PLAYER_ROLES)expect(Object.values(roles)).toContain(role);
  });
  it("maintains hard composition and duo integrity in both teams",()=>{
    const players=team(Array(12).fill(PLAYER_ROLES)).map((p,i)=>({...p,...(i<2?{partyId:"duo"}:{})}));
    const result=splitTeams(players);
    expect([result.A,result.B].some(ids=>ids.includes("p0")&&ids.includes("p1"))).toBe(true);
    for(const ids of [result.A,result.B]){
      const assigned=ids.map(id=>result.assignedRoles![id]);
      expect(assigned.filter(r=>roleGroup(r)==="TANK")).toHaveLength(2);
      expect(assigned.filter(r=>r==="SUP").length).toBeGreaterThanOrEqual(2);
    }
  });
  it("does not open a lobby with fewer than four supports",()=>{
    const roles=[...Array(4).fill(["MAIN_TANK","OFF_TANK"]),...Array(5).fill(["HITSCAN_DPS","FLEX_DPS"]),...Array(3).fill(["SUP"])];
    expect(findMatch(team(roles).map(p=>({playerId:p.id,playRoles:p.playRoles,mm:1100,rankScore:1100,joinedAt:0})),1000)).toBeNull();
  });
});
