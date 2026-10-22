import {expect,it} from 'vitest';
import {teamDisplay} from './team-display';
import type {PublicPlayer,PlayerRole} from './types';
const players=(input:Record<string,PlayerRole>)=>Object.fromEntries(Object.entries(input).map(([id,playRole])=>[id,{id,playRole}])) as Record<string,PublicPlayer>;
it('groups specialized tanks before DPS and supports, preserving their actual assignment',()=>{
 const result=teamDisplay(['s','d','t'],players({s:'SUP',d:'FLEX_DPS',t:'OFF_TANK'}));
 expect(result.map(r=>[r.id,r.specialization])).toEqual([['t','OFF_TANK'],['d','FLEX_DPS'],['s','SUP']]);
});
it('places a Flex next to DPS when the team has two tanks and two supports',()=>{
 const ids=['s1','f','t1','d','s2','t2'];
 const result=teamDisplay(ids,players({s1:'SUP',s2:'SUP',t1:'TANK',t2:'TANK',d:'DPS',f:'FLEX'}));
 expect(result.map(r=>r.id)).toEqual(['t1','t2','f','d','s1','s2']);
 expect(result.find(r=>r.id==='f')).toMatchObject({role:'DPS',flex:true});
 expect(ids).toEqual(['s1','f','t1','d','s2','t2']);
});
it('honors assigned match roles and keeps stable ordering within roles',()=>{
 expect(teamDisplay(['s','f','d'],players({s:'SUP',f:'FLEX',d:'DPS'}),{f:'TANK'}).map(r=>[r.id,r.role])).toEqual([['f','TANK'],['d','DPS'],['s','SUP']]);
});
it('spreads multiple unassigned Flex players across missing roles',()=>{
 const result=teamDisplay(['s','f1','f2','d'],players({s:'SUP',f1:'FLEX',f2:'FLEX',d:'DPS'}));
 expect(result.find(r=>r.id==='f1')?.role).toBe('TANK');
 expect(result.find(r=>r.id==='f2')?.role).toBe('TANK');
 expect(new Set(result.map(r=>r.id)).size).toBe(4);
});
