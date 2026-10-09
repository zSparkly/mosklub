import {beforeEach,describe,it,expect,vi} from "vitest";
const mocks=vi.hoisted(()=>({getMe:vi.fn(),updateMany:vi.fn()}));
vi.mock("@/lib/db/me",()=>({getMe:mocks.getMe}));
vi.mock("@/lib/db/client",()=>({db:{player:{updateMany:mocks.updateMany}}}));
import {POST} from "@/app/api/profile/badge/route";
const req=(body:unknown,origin="https://mosklub.test")=>new Request("http://internal/api/profile/badge",{method:"POST",headers:{host:"mosklub.test",origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();mocks.getMe.mockResolvedValue({id:"me"});mocks.updateMany.mockResolvedValue({count:1});});
describe("badge ownership API",()=> {
  it("requires authentication",async()=>{mocks.getMe.mockResolvedValue(null);expect((await POST(req({selectedTag:"MSK"}))).status).toBe(401);});
  it("rejects cross-site writes",async()=>expect((await POST(req({selectedTag:"MSK"},"https://other.test"))).status).toBe(403));
  it("rejects NOVATO and missing selections",async()=>{for(const body of [{selectedTag:"NOVATO"},{}])expect((await POST(req(body))).status).toBe(400);expect(mocks.updateMany).not.toHaveBeenCalled();});
  it("checks earned ownership atomically and ignores a supplied player ID",async()=>{
    expect((await POST(req({id:"other",selectedTag:"PRO",tags:["PRO"]}))).status).toBe(200);
    expect(mocks.updateMany).toHaveBeenCalledWith({where:{id:"me",tags:{has:"PRO"}},data:{selectedTag:"PRO"}});
  });
  it("denies unearned or concurrently revoked badges",async()=>{mocks.updateMany.mockResolvedValue({count:0});expect((await POST(req({selectedTag:"PRO"}))).status).toBe(403);});
  it("allows hiding the badge without altering earned tags",async()=>{expect((await POST(req({selectedTag:null}))).status).toBe(200);expect(mocks.updateMany).toHaveBeenCalledWith({where:{id:"me"},data:{selectedTag:null}});});
});
