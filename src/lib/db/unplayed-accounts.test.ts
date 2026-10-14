import { beforeEach, describe, expect, it, vi } from "vitest";
import { unplayedAccounts } from "./unplayed-accounts";
import type { PrismaClient } from "@prisma/client";
const mocks = vi.hoisted(() => ({ getMe: vi.fn(), count: vi.fn(), findMany: vi.fn() }));
vi.mock("@/lib/db/me", () => ({ getMe: mocks.getMe, isMod: (p: {role?:string} | null) => !!p && ["MOD", "ADMIN", "OWNER"].includes(p.role ?? "") }));
vi.mock("@/lib/db/client", () => ({ db: { player: { count: mocks.count, findMany: mocks.findMany }, $transaction: (fn: (tx: unknown) => unknown) => fn({player:{count:mocks.count,findMany:mocks.findMany}}) } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { unplayedAccountsAction } from "@/app/[locale]/app/(shell)/mod/actions";
const db = { $transaction: (fn: (tx: unknown) => unknown) => fn({player:{count:mocks.count,findMany:mocks.findMany}}) } as unknown as PrismaClient;
beforeEach(() => { vi.clearAllMocks(); mocks.count.mockResolvedValue(101); mocks.findMany.mockResolvedValue([]); });
describe("unplayed moderation accounts", () => {
  it("protects the list from unauthenticated and ordinary users", async () => {
    for(const me of [null, {role:"PLAYER"}]) { mocks.getMe.mockResolvedValue(me); await expect(unplayedAccountsAction()).rejects.toThrow("forbidden"); }
    expect(mocks.count).not.toHaveBeenCalled();
    for(const role of ["MOD","ADMIN","OWNER"]) { mocks.getMe.mockResolvedValue({role}); await expect(unplayedAccountsAction()).resolves.toMatchObject({total:101}); }
  });
  it("uses lifetime history and excludes staff, bots, recorded and ongoing play", async () => {
    await unplayedAccounts(db);
    const where=mocks.count.mock.calls[0][0].where;
    expect(where).toMatchObject({isBot:false,role:"PLAYER",matchesPlayed:0,seats:{none:{match:{OR:[{status:{in:["READY_CHECK","MAP_VETO","LOBBY_CREATING","IN_PROGRESS","COMPLETED","UNDER_REVIEW","INVALIDATED"]}},{state:{path:["startedAt"],gt:0}}]}}}});
    expect(JSON.stringify(where)).not.toContain("seasonId");
    expect(mocks.findMany.mock.calls[0][0].where).toEqual(where);
    expect(mocks.findMany.mock.calls[0][0].select).not.toHaveProperty("email");
  });
  it("bounds pagination and preserves stable ordering and full totals", async () => {
    expect(await unplayedAccounts(db,999)).toMatchObject({page:3,totalPages:3,total:101});
    expect(mocks.findMany.mock.calls[0][0]).toMatchObject({skip:100,take:50,orderBy:[{createdAt:"asc"},{id:"asc"}]});
    expect(await unplayedAccounts(db,NaN)).toMatchObject({page:1});
    mocks.count.mockResolvedValue(0);
    expect(await unplayedAccounts(db,-1)).toMatchObject({page:1,totalPages:1,total:0});
  });
  it("searches name, nickname and MSK ID on the server", async () => {
    await unplayedAccounts(db,1,"  MSK-example  ");
    expect(mocks.count.mock.calls[0][0].where.OR).toEqual(["name","nickname","mosklubId"].map(field => ({[field]:{contains:"MSK-example",mode:"insensitive"}})));
  });
});
