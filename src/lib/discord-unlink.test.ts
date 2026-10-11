import {beforeEach,it,expect,vi} from "vitest";
const m=vi.hoisted(()=>({user:vi.fn(),remove:vi.fn(),clear:vi.fn(),player:vi.fn(),match:vi.fn(),update:vi.fn(),sql:vi.fn()}));
vi.mock("@clerk/backend",()=>({createClerkClient:()=>({users:{getUser:m.user,deleteUserExternalAccount:m.remove}})}));
vi.mock("./discord-account",()=>({clearDiscordCache:m.clear}));
import {unlinkDiscord} from "./discord-unlink";
const db={player:{findUnique:m.player},match:{findFirst:m.match},$transaction:async(fn:Function)=>fn({player:{update:m.update},$executeRaw:m.sql})};
beforeEach(()=>{
 vi.clearAllMocks();m.player.mockResolvedValue({id:"me",clerkId:"clerk-me",isBot:false});m.match.mockResolvedValue(null);
 m.user.mockResolvedValue({externalAccounts:[{id:"discord",provider:"oauth_discord"},{id:"google",provider:"oauth_google",verification:{status:"verified"}}],passwordEnabled:false,emailAddresses:[]});
});
it("removes only own Discord, preserving other login and profile data",async()=>{
 expect(await unlinkDiscord(db as never,"me")).toBeNull();
 expect(m.remove).toHaveBeenCalledOnce();expect(m.remove).toHaveBeenCalledWith({userId:"clerk-me",externalAccountId:"discord"});
 expect(m.update).toHaveBeenCalledOnce();expect(m.update).toHaveBeenCalledWith({where:{id:"me"},data:{discordId:null}});
 expect(m.sql).toHaveBeenCalledOnce();expect(m.clear).toHaveBeenCalledWith("clerk-me");
});
it("blocks removing the only login method",async()=>{
 m.user.mockResolvedValue({externalAccounts:[{id:"discord",provider:"oauth_discord"}],passwordEnabled:false,emailAddresses:[{verification:{status:"verified"}}]});
 expect(await unlinkDiscord(db as never,"me")).toBe("only_login");expect(m.remove).not.toHaveBeenCalled();expect(m.update).not.toHaveBeenCalled();
});
it("blocks active matches",async()=>{
 m.match.mockResolvedValue({id:"active"});expect(await unlinkDiscord(db as never,"me")).toBe("busy");expect(m.user).not.toHaveBeenCalled();
});
it("supports direct OAuth links without removing a Discord-only login",async()=>{
 m.user.mockResolvedValue({externalAccounts:[],passwordEnabled:false,emailAddresses:[]});
 expect(await unlinkDiscord(db as never,"me")).toBeNull();expect(m.remove).not.toHaveBeenCalled();expect(m.update).toHaveBeenCalledOnce();
});
it("does not clear the stored link if Clerk removal fails",async()=>{
 m.remove.mockRejectedValueOnce(new Error("offline"));await expect(unlinkDiscord(db as never,"me")).rejects.toThrow("offline");expect(m.sql).not.toHaveBeenCalled();
});
