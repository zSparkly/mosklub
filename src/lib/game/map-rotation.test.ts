import { expect, it } from "vitest";
import {mapSlate,type MapExposure} from "./map-rotation";
import {MAPS} from "@/lib/game-data";
import {shuffled} from "./rng";
const pool=MAPS.map(m=>m.slug);
it("never repeats the immediately previous veto slate and rotates the whole pool",()=>{
  const history:MapExposure[]=[];const seen=new Set<string>();
  for(let i=0;i<100;i++){
    const maps=mapSlate(pool,["p"],history,`match-${i}`);
    expect(maps).toHaveLength(3);expect(new Set(maps).size).toBe(3);
    expect(maps.some(m=>history.at(-1)?.maps.includes(m))).toBe(false);
    maps.forEach(m=>seen.add(m));history.push({id:String(i),playerIds:["p"],maps});
  }
  expect(seen.size).toBe(pool.length);
});
it("prioritizes maps not recently offered to these players, not only global history",()=>{
  const history=[{id:"old",playerIds:["p"],maps:pool.slice(0,3)},{id:"new",playerIds:["other"],maps:pool.slice(3,6)}];
  const maps=mapSlate(pool,["p"],history,"test");
  expect(maps.every(m=>!pool.slice(0,6).includes(m))).toBe(true);
  expect(mapSlate(pool,["p"],history,"test")).toEqual(maps);
});
it("falls back safely for small pools without mutating history",()=>{
  const history=[{id:"x",playerIds:["p"],maps:pool.slice(0,3)}];
  const snapshot=JSON.stringify(history);
  expect(new Set(mapSlate(pool.slice(0,3),["p"],history,"x")).size).toBe(3);
  expect(JSON.stringify(history)).toBe(snapshot);
});
it("automatic tie breaks do not favor any surviving position",()=>{
  const counts=[0,0,0];
  for(let i=0;i<10000;i++){
    const initial=["a","b","c"],left=[...initial];
    for(let turn=0;turn<2;turn++){
      const banned=shuffled(left,`match-${i}|auto-veto-v3|${turn}`)[0];left.splice(left.indexOf(banned),1);
    }
    counts[initial.indexOf(left[0])]++;
  }
  for(const n of counts){expect(n).toBeGreaterThan(3000);expect(n).toBeLessThan(3700);}
});
