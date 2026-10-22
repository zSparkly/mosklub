import {PLAYER_ROLES,roleGroup} from "./player-roles";
type RolePlayer = { id: string; playRoles?: string[] };
// Historical/internal compatibility only; real queue admission validates the new selections.
function options(player:RolePlayer):string[] {
  return [...new Set((player.playRoles?.length ? player.playRoles : ["FLEX"]).flatMap(role=>
    role==="TANK" ? ["MAIN_TANK","OFF_TANK"] : role==="DPS" ? ["HITSCAN_DPS","FLEX_DPS"] : role==="FLEX" ? PLAYER_ROLES : PLAYER_ROLES.some(candidate=>candidate===role) ? [role] : []))];
}
export function compositionPenalty(assigned:Record<string,string>):number {
  const roles=Object.values(assigned);
  return Math.max(0,roles.filter(r=>r==="SUP").length-2)*2 +
    (["MAIN_TANK","OFF_TANK"].every(r=>roles.includes(r))?0:1) +
    (["HITSCAN_DPS","FLEX_DPS"].every(r=>roles.includes(r))?0:1);
}
const cache=new Map<string,string[]|null>();
export function assignRoles(players:RolePlayer[], limit=3):Record<string,string>|null {
  const key=JSON.stringify([limit,players.map(p=>options(p))]);
  if(!cache.has(key)){
    const canonical=players.map((p,i)=>({...p,id:String(i)}));
    const result=assignUncached(canonical,limit);
    if(cache.size>=2000)cache.delete(cache.keys().next().value!);
    cache.set(key,result?canonical.map(p=>result[p.id]):null);
  }
  const result=cache.get(key);
  return result?Object.fromEntries(players.map((p,i)=>[p.id,result[i]])):null;
}
function assignUncached(players:RolePlayer[], limit:number):Record<string,string>|null {
  const scale=players.length===12 && limit===6 ? 2 : 1;
  const full=(players.length===6 && limit===3) || scale===2;
  const counts={TANK:0,SUP:0,DPS:0};
  const ordered=[...players].sort((a,b)=>options(a).length-options(b).length);
  const assigned:Record<string,string>={};
  const visited=new Set<string>();
  let best:Record<string,string>|null=null,bestCost=Infinity;
  const visit=(i:number):void=>{
    if(bestCost===0)return;
    const key=JSON.stringify([i,counts,...["MAIN_TANK","OFF_TANK","HITSCAN_DPS","FLEX_DPS"].map(r=>Object.values(assigned).includes(r))]);
    if(visited.has(key))return;visited.add(key);
    if(i===ordered.length){
      if(full && (counts.TANK!==2*scale || counts.SUP<2*scale))return;
      const cost=scale===2 || !full ? 0 : compositionPenalty(assigned);
      if(cost<bestCost){best={...assigned};bestCost=cost;}return;
    }
    const player=ordered[i];
    for(const role of options(player)){
      const group=roleGroup(role)!;
      const capacity=full ? (group==="TANK"||group==="DPS"?2*scale:4*scale) : limit;
      if(counts[group]>=capacity)continue;
      counts[group]++;assigned[player.id]=role;
      visit(i+1);counts[group]--;delete assigned[player.id];
    }
  };
  visit(0);return best;
}
