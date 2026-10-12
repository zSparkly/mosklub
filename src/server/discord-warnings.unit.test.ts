import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { DiscordWarnings } from "./discord-warnings";
vi.mock("discord.js",()=>({Client:class {},MessageFlags:{Ephemeral:64},PermissionFlagsBits:{Administrator:8n,ManageRoles:1n<<28n,ModerateMembers:1n<<40n,BanMembers:4n}}));
function fixture(patch:Record<string,unknown>={}) {
  const row={id:"123456789012345678",guildId:"guild",userId:"player",moderatorId:"mod",privateMessage:"JUSTIFICATIVA PRIVADA",createdAt:new Date(),expiresAt:new Date(Date.now()+604800000),ban:false,applied:false,dmStatus:null,publicMessageId:null,expired:false,...patch};
  const tx={$queryRaw:vi.fn(async (parts:TemplateStringsArray)=>parts.join("").includes("advisory")?[{locked:true}]:parts.join("").includes("count(*)")?[{n:0n}]:[row]),$executeRaw:vi.fn(async (_parts:TemplateStringsArray,..._values:unknown[])=>1)};
  const db={$transaction:async(fn:(t:unknown)=>Promise<unknown>)=>fn(tx)} as unknown as PrismaClient;
  const bot=new DiscordWarnings(db,"token","guild","public","role");
  const api=vi.spyOn(bot as unknown as {api:(path:string,method?:string,body?:unknown)=>Promise<unknown>},"api").mockImplementation(async path=>({id:path==="/users/@me/channels"?"dm":"message"}));
  return {bot,api,tx,row};
}
it("applies the role, sends the private text only to the DM, and posts a generic announcement",async()=>{
  const {bot,api}=fixture(); await bot.tick();
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/player/roles/role","PUT");
  expect(api).toHaveBeenCalledWith("/channels/dm/messages","POST",expect.objectContaining({content:expect.stringContaining("JUSTIFICATIVA PRIVADA")}));
  expect(api).toHaveBeenCalledWith("/channels/public/messages","POST",expect.objectContaining({content:expect.not.stringContaining("JUSTIFICATIVA PRIVADA")}));
});
it("a second warning bans without deleting messages",async()=>{
  const {bot,api}=fixture({ban:true}); await bot.tick();
  expect(api).toHaveBeenCalledWith("/guilds/guild/bans/player","PUT",{delete_message_seconds:0});
});

it("uses separate stable nonces for DM and public channel delivery",async()=>{
  const {bot,api}=fixture();await bot.tick();
  expect(api).toHaveBeenCalledWith("/channels/dm/messages","POST",expect.objectContaining({nonce:"123456789012345678",enforce_nonce:true}));
  expect(api).toHaveBeenCalledWith("/channels/public/messages","POST",expect.objectContaining({nonce:"pub:123456789012345678",enforce_nonce:true}));
});
it("retries only the pending public announcement without another DM or punishment",async()=>{
  const {bot,api}=fixture({applied:true,dmStatus:"sent"});await bot.tick();
  expect(api).toHaveBeenCalledTimes(1);
  expect(api).toHaveBeenCalledWith("/channels/public/messages","POST",expect.objectContaining({nonce:"pub:123456789012345678"}));
});
it("expiration removes the role and updates the announcement without sending another DM",async()=>{
  const {bot,api}=fixture({expiresAt:new Date(Date.now()-1),applied:true,dmStatus:"sent",publicMessageId:"old"}); await bot.tick();
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/player/roles/role","DELETE");
  expect(api).not.toHaveBeenCalledWith("/users/@me/channels","POST",expect.anything());
  expect(api).toHaveBeenCalledWith("/channels/public/messages/old","PATCH",expect.objectContaining({content:expect.stringContaining("terminou")}));
});
it("blocked DMs do not prevent the warning and are recorded for the moderator",async()=>{
  const {bot,api,tx}=fixture(); api.mockImplementation(async path=>{if(path==="/users/@me/channels")throw new Error("Discord warning HTTP 403 code 50007");return{id:"message"};}); await bot.tick();
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/player/roles/role","PUT");
  expect(tx.$executeRaw.mock.calls.some(([parts])=>parts.join("").includes("'blocked'"))).toBe(true);
});
it("Discord 50278 does not block role or public announcement",async()=>{
  const {bot,api,tx}=fixture();
  api.mockImplementation(async path=>{if(path==="/users/@me/channels")throw new Error("Discord warning HTTP 403 code 50278");return{id:"message"};});
  await bot.tick();
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/player/roles/role","PUT");
  expect(api).toHaveBeenCalledWith("/channels/public/messages","POST",expect.anything());
  expect(tx.$executeRaw.mock.calls.some(([parts])=>parts.join("").includes("'blocked'"))).toBe(true);
});
it("transient DM errors retain retries without blocking punishment or other users",async()=>{
  const {bot,api,tx,row}=fixture();
  tx.$queryRaw.mockImplementation(async(parts:TemplateStringsArray)=>parts.join("").includes("advisory")?[{locked:true}]:[row,{...row,id:"second",userId:"other"}] as never);
  api.mockImplementation(async path=>{if(path==="/users/@me/channels")throw new Error("Discord warning HTTP 503 code 0");return{id:"message"};});
  const log=vi.spyOn(console,"error").mockImplementation(()=>{});
  try {await bot.tick();} finally {log.mockRestore();}
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/player/roles/role","PUT");
  expect(api).toHaveBeenCalledWith("/guilds/guild/members/other/roles/role","PUT");
  expect(api).toHaveBeenCalledWith("/channels/public/messages","POST",expect.anything());
  expect(tx.$executeRaw.mock.calls.some(([parts])=>parts.join("").includes("'blocked'"))).toBe(false);
});

it("loads the empty role cache before permission and hierarchy checks after restart",async()=>{
  const {bot,api}=fixture();
  let loaded=false;
  const highest={comparePositionTo:()=>1};
  const roles={cache:{has:()=>false},get highest(){if(!loaded)throw new Error("empty role cache");return highest;}};
  const member={id:"123456789012345679",user:{bot:false},roles,permissions:{bitfield:0n}};
  const actor={id:"moderator",roles,permissions:{bitfield:8n,has:()=>true}};
  const botMember={roles,permissions:{has:()=>false}};
  const roleFetch=vi.fn(async(id?:string)=>{if(!id)loaded=true;return {};});
  const guild={ownerId:"owner",roles:{fetch:roleFetch},members:{fetch:vi.fn(async(id:string)=>id===actor.id?actor:member),fetchMe:async()=>botMember},channels:{fetch:async()=>({permissionsFor:()=>({has:()=>true})})}};
  const internal=bot as unknown as {client:unknown;interaction:(i:unknown)=>Promise<void>};
  internal.client={guilds:{fetch:async()=>guild}};
  const i={id:"interaction",guildId:"guild",memberPermissions:{bitfield:8n},user:{id:actor.id},isChatInputCommand:()=>false,isModalSubmit:()=>true,customId:`warning:${member.id}:0`,fields:{getTextInputValue:(key:string)=>key==="confirm"?"ADVERTIR":"Private reason"},deferReply:vi.fn(),editReply:vi.fn()};
  const log=vi.spyOn(console,"error").mockImplementation(()=>{});
  await internal.interaction(i);
  expect(roleFetch.mock.calls[0]).toEqual([]);
  expect(i.editReply).toHaveBeenCalledWith({content:expect.stringContaining("Faltam permissões")});
  expect(api).not.toHaveBeenCalled();
  log.mockRestore();
});
