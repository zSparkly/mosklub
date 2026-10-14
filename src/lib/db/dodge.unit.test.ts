import { expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { recordDodge } from "./dodge";
import { createMatch } from "@/lib/game/match";
it("records one quitter's debit, progressive cooldown and eleven confirmation tickets in one transaction", async () => {
  const m = createMatch("dodge", 1, 1000, Array.from({length:12}, (_,i)=>({id:`p${i}`,mm:1000})));
  m.status = "CANCELLED";
  const tx = { match: { updateMany: vi.fn(async()=>({count:1})) }, player: { update: vi.fn(async()=>({})) }, pointTx: { create: vi.fn(async()=>({})) }, $executeRaw: vi.fn(async()=>1), $queryRaw: vi.fn().mockResolvedValueOnce([{id:"p0"}]).mockResolvedValueOnce([{count:1}]) };
  const db = { $transaction: async (fn: (t: typeof tx)=>Promise<unknown>) => fn(tx) } as unknown as PrismaClient;
  const result = await recordDodge(db,m,"p0","Quitter",-30,2000);
  expect(result.until).toBe(2000+15*60000);
  expect(tx.pointTx.create).toHaveBeenCalledTimes(1);
  expect(tx.pointTx.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({playerId:"p0",amount:-30,kind:"QUIT_PENALTY"}) }));
  expect(tx.$executeRaw).toHaveBeenCalledTimes(12);
  expect(tx.player.update).toHaveBeenCalledTimes(1);
  const countQuery = tx.$queryRaw.mock.calls[1];
  expect(countQuery[0].join("?")).toContain('"issuedAt">');
  expect(countQuery.slice(1)).toEqual(["p0", new Date(2000 - 86400000), new Date(2000)]);
});
it("refuses duplicate or already-finished matches before applying a penalty", async () => {
  const m = createMatch("dodge",1,1000,Array.from({length:12},(_,i)=>({id:`p${i}`,mm:1000})));
  const query = vi.fn();
  const db = { $transaction: async (fn: (t: unknown)=>Promise<unknown>) => fn({match:{updateMany:async()=>({count:0})},$queryRaw:query}) } as unknown as PrismaClient;
  await expect(recordDodge(db,m,"p0","Quitter",-30,2000)).rejects.toThrow("already_finished");
  expect(query).not.toHaveBeenCalled();
});
