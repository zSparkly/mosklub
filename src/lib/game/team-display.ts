import type {PublicPlayer} from './types';
import {roleGroup} from './player-roles';
const roles=['TANK','DPS','SUP'] as const;
/** Presentation only: never changes team membership or matchmaking assignments. */
export function teamDisplay(ids:readonly string[],players:Record<string,PublicPlayer>,assigned:Record<string,string>={}) {
  const counts={TANK:0,DPS:0,SUP:0};
  const rows=ids.map((id,index)=>{
    const player=players[id];
    const chosen=assigned[id]??player?.playRoles?.[0]??player?.playRole;
    const role=chosen?roleGroup(chosen):null;
    if(role)counts[role]++;
    return {id,index,role,specialization:chosen,flex:player?.playRole==='FLEX'||player?.playRoles?.includes('FLEX')||chosen==='FLEX'};
  });
  for(const row of rows){
    if(row.role)continue;
    // Fill the least represented role; ties follow Tank → DPS → Support.
    row.role=roles.reduce<(typeof roles)[number]>((best,role)=>counts[role]<counts[best]?role:best,roles[0]);
    counts[row.role]++;
  }
  return rows.sort((a,b)=>roles.indexOf(a.role!)-roles.indexOf(b.role!)||a.index-b.index);
}
