import {beforeEach,it,expect,vi} from "vitest";
const mocks=vi.hoisted(()=>({getMe:vi.fn(),update:vi.fn()}));
vi.mock("@/lib/db/me",()=>({getMe:mocks.getMe}));
vi.mock("@/lib/db/client",()=>({db:{player:{update:mocks.update}}}));
import {POST} from "@/app/api/profile/roles/route";
const req=(roles:unknown)=>new Request("https://mosklub.test/api/profile/roles",{method:"POST",body:JSON.stringify({roles,id:"another-player"})});
beforeEach(()=>{vi.clearAllMocks();mocks.getMe.mockResolvedValue({id:"me"});});
it("saves only explicitly selected specializations on the authenticated account",async()=>{
 expect((await POST(req(["MAIN_TANK","OFF_TANK","FLEX_DPS"]))).status).toBe(200);
 expect(mocks.update).toHaveBeenCalledWith({where:{id:"me"},data:{playRole:"MAIN_TANK",playRoles:["MAIN_TANK","OFF_TANK","FLEX_DPS"]}});
});
it("rejects old, empty, duplicate and unknown selections without writes",async()=>{
 for(const roles of [[],["FLEX"],["DPS"],["TANK"],["SUP","SUP"],["SUP","BAD"]])expect((await POST(req(roles))).status).toBe(400);
 expect(mocks.update).not.toHaveBeenCalled();
});
it("requires authentication",async()=>{mocks.getMe.mockResolvedValue(null);expect((await POST(req(["SUP"]))).status).toBe(401);expect(mocks.update).not.toHaveBeenCalled();});
