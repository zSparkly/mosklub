// Run only against a disposable isolated database; uses the actual Hub and Discord worker.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseEnv} from "node:util";
import { PrismaClient } from "@prisma/client";
import { Hub } from "../src/server/hub";
import { DiscordVoice, VOICE_ACCESS } from "../src/server/discord-voice";

assert.equal(new URL(process.env.DATABASE_URL!).hostname, "mosklub-discord-smoke-db");
if(process.argv[2]) {
  const saved=parseEnv(readFileSync(process.argv[2],"utf8"));
  process.env.DISCORD_BOT_TOKEN=saved.DISCORD_BOT_TOKEN;
  process.env.CLERK_SECRET_KEY=saved.CLERK_SECRET_KEY;
}
assert(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_GUILD_ID);
const db = new PrismaClient();
const voice = new DiscordVoice(db, process.env.DISCORD_BOT_TOKEN!, process.env.DISCORD_GUILD_ID!);
const hub = new Hub(db, () => {});
let matchId: string | undefined;
async function discord(path: string) {
  const r = await fetch(`https://discord.com/api/v10${path}`, {headers:{Authorization:`Bot ${process.env.DISCORD_BOT_TOKEN}`},signal:AbortSignal.timeout(10000)});
  if(r.status===404) return null;
  assert.equal(r.status,200,`Discord HTTP ${r.status}`);
  return r.json();
}
try {
  assert.equal(await db.player.count(),0,"Test database must be empty");
  await db.season.create({data:{name:"DISCORD SMOKE TEST"}});
  const ids=Array.from({length:12},(_,i)=>`discord-smoke-${i}`);
  for(const id of ids) await db.player.create({data:{id,mosklubId:`TEST-${id}`,isBot:true,name:id,rank:"diamond",rankScore:1000,playRole:"FLEX",playRoles:["FLEX"]}});
  await hub.boot();
  const now=Date.now();
  for(const id of ids) {hub.setOnline(id,true); assert.equal(await hub.join(id,now),null);}
  await hub.step(now+1000); await hub.flush();
  const match=hub.current(ids[0]); assert(match); matchId=match.id;
  assert.equal(match.status,"READY_CHECK");
  for(const id of ids) hub.accept(id,now+1100);
  await hub.flush();
  assert.equal(hub.current(ids[0])?.status,"MAP_VETO");
  await voice.tick();
  const rooms=await db.$queryRaw<{team:string;channelId:string}[]>`SELECT "team","channelId" FROM "DiscordVoiceRoom" WHERE "matchId"=${matchId}`;
  assert.equal(rooms.length,2,"Worker must create two rooms");
  const bot=await discord("/users/@me");
  for(const room of rooms) {
    const channel=await discord(`/channels/${room.channelId}`);
    assert(channel); assert.equal(channel.type,2); assert.equal(channel.user_limit,6);
    const everyone=channel.permission_overwrites.find((p:{id:string})=>p.id===process.env.DISCORD_GUILD_ID);
    assert.equal(BigInt(everyone.deny)&BigInt(VOICE_ACCESS),BigInt(VOICE_ACCESS));
    assert.deepEqual(channel.permission_overwrites.filter((p:{type:number})=>p.type===1).map((p:{id:string})=>p.id),[bot.id]);
  }
  console.log(JSON.stringify({stage:"rooms-created",matchId,players:12,teams:[match.teams.A.length,match.teams.B.length],rooms,private:true,userLimit:6}));
  await db.match.update({where:{id:matchId},data:{status:"CANCELLED"}});
  await voice.tick();
  assert.equal((await db.$queryRaw<unknown[]>`SELECT * FROM "DiscordVoiceRoom" WHERE "matchId"=${matchId}`).length,0);
  for(const room of rooms) assert.equal(await discord(`/channels/${room.channelId}`),null,"Cancelled room must be deleted");
  console.log(JSON.stringify({stage:"cleanup-confirmed",ok:true,productionQueueChanged:false,productionPointsChanged:false}));
} finally {
  if(matchId) {await db.match.updateMany({where:{id:matchId},data:{status:"CANCELLED"}}); await voice.tick();}
  voice.stop(); await db.$disconnect();
}
