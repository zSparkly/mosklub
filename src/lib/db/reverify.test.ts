import {beforeEach,expect,it,vi} from "vitest";
import type {PrismaClient} from "@prisma/client";
import {resetVerification} from "./reverify";
const tx={player:{findUnique:vi.fn(),update:vi.fn()},matchPlayer:{count:vi.fn()},$queryRaw:vi.fn(),$executeRaw:vi.fn()};
const db={$transaction:async(fn:(t:typeof tx)=>unknown)=>fn(tx)} as unknown as PrismaClient;
const player={id:"p",role:"PLAYER",isBot:false,name:"Incorrect name",mrId:"12345678",rank:"celestial",rankScore:1200,rankSource:"manual",verificationStatus:"APPROVED"};
beforeEach(()=>{vi.clearAllMocks();tx.player.findUnique.mockImplementation(async({where})=>where.id==="mod"?{role:"MOD"}:player);tx.matchPlayer.count.mockResolvedValue(0);tx.player.update.mockResolvedValue({});});
it("requires a staff actor and a valid reason before changes",async()=>{
  expect(await resetVerification(db,"mod","p","",1000)).toBe("reason_required");
  expect(tx.player.findUnique).not.toHaveBeenCalled();
  tx.player.findUnique.mockResolvedValue({role:"PLAYER"});
  expect(await resetVerification(db,"mod","p","Wrong registration",1000)).toBe("forbidden");
  expect(tx.player.update).not.toHaveBeenCalled();
});
it("protects staff and bots and refuses duplicate reopening",async()=>{
  for(const [patch,error] of [[{role:"OWNER"},"protected"],[{isBot:true},"protected"],[{verificationStatus:"PENDING"},"already_pending"],[{verificationStatus:"NOT_SUBMITTED"},"already_pending"]] as const){
    tx.player.findUnique.mockImplementation(async({where})=>where.id==="mod"?{role:"MOD"}:{...player,...patch});
    expect(await resetVerification(db,"mod","p","Wrong registration",1000)).toBe(error);
  }
  expect(tx.player.update).not.toHaveBeenCalled();expect(tx.$executeRaw).not.toHaveBeenCalled();
});
it("refuses players with an active match",async()=>{
  tx.matchPlayer.count.mockResolvedValue(1);
  expect(await resetVerification(db,"mod","p","Wrong registration",1000)).toBe("busy");
  expect(tx.$executeRaw).not.toHaveBeenCalled();expect(tx.player.update).not.toHaveBeenCalled();
});
it("records previous data and resets official fields without touching points or identity",async()=>{
  expect(await resetVerification(db,"mod","p","Wrong registration",1000)).toBeNull();
  expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
  const audit=tx.$executeRaw.mock.calls[0];
  expect(audit.slice(1,4)).toEqual(["p","mod","Wrong registration"]);
  expect(JSON.parse(audit[4])).toMatchObject(player);
  const patch=tx.player.update.mock.calls[0][0].data;
  expect(patch).toMatchObject({name:null,mrId:null,rank:"UNVERIFIED",rankScore:1000,verificationStatus:"PENDING",verificationRequestedAt:new Date(1000),verifiedAt:null,verifiedById:null});
  for(const field of ["nickname","clerkId","discordId","tags","bio","socialLinks","matchesPlayed","cooldownUntil","bannedUntil"])expect(patch).not.toHaveProperty(field);
});
it("does not reset the profile when the audit insert fails",async()=>{
  tx.$executeRaw.mockRejectedValueOnce(new Error("audit failed"));
  await expect(resetVerification(db,"mod","p","Wrong registration",1000)).rejects.toThrow("audit failed");
  expect(tx.player.update).not.toHaveBeenCalled();
});
