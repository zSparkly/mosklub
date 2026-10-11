import {beforeEach,describe,it,expect,vi} from "vitest";
import sharp from "sharp";
const mocks=vi.hoisted(()=>({getMe:vi.fn(),update:vi.fn(),upsert:vi.fn()}));
vi.mock("@/lib/db/me",()=>({getMe:mocks.getMe}));
vi.mock("@/lib/db/client",()=>({db:{$transaction:async(fn:Function)=>fn({player:{update:mocks.update},profileMedia:{upsert:mocks.upsert}})}}));
import {POST} from "@/app/api/profile/customization/route";
const profile={nickname:" New nickname ",favoriteHeroes:["loki","thor","hela"]};
const req=(body:unknown,origin="https://mosklub.test")=>new Request("http://internal:3000/api/profile/customization",{method:"POST",headers:{host:"mosklub.test",origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
beforeEach(()=>{vi.clearAllMocks();mocks.getMe.mockResolvedValue({id:"signed-in-player"});});
describe("profile API",()=>{
  it("saves and clears social links only for the authenticated player",async()=>{
    expect((await POST(req({socialLinks:{twitter:"https://x.com/player",website:"https://linktr.ee/player"},id:"other"}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{socialLinks:{twitter:"https://x.com/player",website:"https://linktr.ee/player"}}});
    expect((await POST(req({socialLinks:{}}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{socialLinks:{}}});
  });
  it("rejects unsafe URLs and impersonated social domains",async()=>{
    for(const socialLinks of [{website:"javascript:alert(1)"},{twitter:"https://x.com.evil.test/player"},{instagram:"https://evil.test"},{website:"http://example.com"},{website:"https://user:password@example.com"},{website:"https://127.0.0.1"},{website:"https://localhost"},{unknown:"https://example.com"}])expect((await POST(req({socialLinks}))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("saves the signed-in player's plain-text bio without changing other fields",async()=>{
    expect((await POST(req({bio:"  DPS\nGosto de jogar!  ",id:"someone-else"}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{bio:"DPS\nGosto de jogar!"}});
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("can clear a bio",async()=>{
    expect((await POST(req({bio:" "}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{bio:null}});
  });
  it("rejects oversized, invalid and control-character bios",async()=>{
    for(const bio of ["x".repeat(501),42,null,"bad\u0000bio"]) expect((await POST(req({bio}))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("edits a nickname without requiring or overwriting favorite heroes",async()=>{
    expect((await POST(req({nickname:"Sparkly"}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{nickname:"Sparkly"}});
  });
  it("edits favorites independently of the nickname",async()=>{
    expect((await POST(req({favoriteHeroes:profile.favoriteHeroes}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{favoriteHeroes:profile.favoriteHeroes}});
  });
  it("changes only the requested image",async()=>{
    expect((await POST(req({banner:null}))).status).toBe(200);
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.upsert.mock.calls[0][0].update).toEqual({avatar:undefined,banner:null});
  });
  it("rejects empty patches",async()=>expect((await POST(req({}))).status).toBe(400));
  it("rejects cross-origin edits",async()=>expect((await POST(req(profile,"https://other.test"))).status).toBe(403));
  it("requires authentication",async()=>{mocks.getMe.mockResolvedValue(null);expect((await POST(req(profile))).status).toBe(401);expect(mocks.update).not.toHaveBeenCalled();});
  it("updates only the signed-in player and preserves media when omitted",async()=>{
    expect((await POST(req({...profile,id:"someone-else",role:"ADMIN",name:"wrong"}))).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({where:{id:"signed-in-player"},data:{nickname:"New nickname",favoriteHeroes:profile.favoriteHeroes}});
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("rejects an invalid hero selection without writing",async()=>{expect((await POST(req({...profile,favoriteHeroes:["fake"]}))).status).toBe(400);expect(mocks.update).not.toHaveBeenCalled();});
  it("saves zero, one and two favorites",async()=>{for(const favoriteHeroes of [[],["loki"],["loki","thor"]])expect((await POST(req({favoriteHeroes}))).status).toBe(200);});
  it("rejects SVG and external image URLs",async()=>{for(const avatar of ["data:image/svg+xml;base64,AAAA","https://external.test/photo.png"])expect((await POST(req({...profile,avatar}))).status).toBe(400);expect(mocks.update).not.toHaveBeenCalled();});
  it("normalizes images to WebP and stores them atomically",async()=>{
    const input=await sharp({create:{width:20,height:10,channels:3,background:"purple"}}).png().toBuffer();
    expect((await POST(req({...profile,avatar:`data:image/png;base64,${input.toString("base64")}`}))).status).toBe(200);
    const bytes=mocks.upsert.mock.calls[0][0].create.avatar;
    const meta=await sharp(bytes).metadata();
    expect(meta.format).toBe("webp");expect(meta.width).toBe(400);expect(meta.height).toBe(400);
  });
  it("can explicitly clear a photo without clearing the banner",async()=>{
    expect((await POST(req({...profile,avatar:null}))).status).toBe(200);
    expect(mocks.upsert.mock.calls[0][0].update).toEqual({avatar:null,banner:undefined});
  });
  it("normalizes a banner to panoramic WebP",async()=>{
    const input=await sharp({create:{width:50,height:50,channels:3,background:"blue"}}).jpeg().toBuffer();
    expect((await POST(req({banner:`data:image/jpeg;base64,${input.toString("base64")}`}))).status).toBe(200);
    const meta=await sharp(mocks.upsert.mock.calls[0][0].create.banner).metadata();
    expect(meta.format).toBe("webp");expect(meta.width).toBe(1400);expect(meta.height).toBe(400);
  });
});
