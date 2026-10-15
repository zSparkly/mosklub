import {beforeEach,describe,it,expect,vi} from "vitest";
const mocks=vi.hoisted(()=>({auth:vi.fn(),findUnique:vi.fn()}));
vi.mock("@clerk/nextjs/server",()=>({auth:mocks.auth}));
vi.mock("@/lib/db/client",()=>({db:{profileMedia:{findUnique:mocks.findUnique}}}));
import {GET} from "@/app/api/profile/[id]/[kind]/route";
const params={params:Promise.resolve({id:"player",kind:"avatar"})};
const request=(query="",headers={})=>new Request(`https://mosklub.test/api/profile/player/avatar${query}`,{headers});
beforeEach(()=>{vi.clearAllMocks();mocks.auth.mockResolvedValue({userId:"viewer"});mocks.findUnique.mockResolvedValue({avatar:new Uint8Array([1,2,3])});});
describe("profile media delivery",()=>{
  it("keeps media authenticated",async()=>{
    mocks.auth.mockResolvedValue({userId:null});
    expect((await GET(request(),params)).status).toBe(401);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });
  it("privately caches versioned photos, never in a shared cache",async()=>{
    const res=await GET(request("?v=123"),params);
    expect(res.headers.get("cache-control")).toBe("private, max-age=300, must-revalidate");
    expect(res.headers.get("vary")).toBe("Cookie");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1,2,3]));
  });
  it("revalidates unversioned photos so uploads are not hidden by stale cache",async()=>{
    expect((await GET(request(),params)).headers.get("cache-control")).toBe("private, no-cache");
  });
  it("supports conditional requests and changes etags after replacement",async()=>{
    const etag=(await GET(request(),params)).headers.get("etag")!;
    const same=await GET(request("",{"if-none-match":etag}),params);
    expect(same.status).toBe(304);expect(await same.text()).toBe("");
    mocks.findUnique.mockResolvedValue({avatar:new Uint8Array([4])});
    expect((await GET(request("",{"if-none-match":etag}),params)).status).toBe(200);
  });
  it("returns 404 for missing media and unsupported kinds",async()=>{
    mocks.findUnique.mockResolvedValue(null);
    expect((await GET(request(),params)).status).toBe(404);
    expect((await GET(request(),{params:Promise.resolve({id:"player",kind:"secret"})})).status).toBe(404);
  });
});
