import { expect, it } from "vitest";
import { voicePermissions, VOICE_ACCESS, voiceRoomName } from "./discord-voice";
import { verifiedDiscordId } from "@/lib/discord-account";
import { makeDiscordState, validDiscordState } from "@/lib/discord-oauth-state";

it("binds Discord OAuth to its original session, cookie and expiry", () => {
  const state = makeDiscordState("user", "session", "secret", 1000);
  expect(validDiscordState(state, state, "user", "session", "secret", 1001)).toBe(true);
  expect(validDiscordState(state, undefined, "user", "session", "secret", 1001)).toBe(false);
  expect(validDiscordState(state, state, "other", "session", "secret", 1001)).toBe(false);
  expect(validDiscordState(state, state, "user", "other", "secret", 1001)).toBe(false);
  expect(validDiscordState(state, state, "user", "session", "wrong", 1001)).toBe(false);
  expect(validDiscordState(state, state, "user", "session", "secret", 601000)).toBe(false);
});

it("allows everyone to see rooms but grants voice access only to the bot and this team", () => {
  const permissions = voicePermissions("guild", "bot", ["a", "b", "a"]);
  expect(permissions[0]).toEqual({ id: "guild", type: 0, allow: "1024", deny: "3145728" });
  expect(BigInt(permissions[0].deny) & 1048576n).toBe(1048576n);
  expect(BigInt(permissions[0].allow) & 1048576n).toBe(0n);
  expect(permissions.filter(p => p.type === 1).map(p => p.id)).toEqual(["bot", "a", "b"]);
  expect(permissions.find(p => p.id === "a")?.allow).toBe(VOICE_ACCESS);
  expect(permissions.some(p => p.id === "opponent")).toBe(false);
  // Discord forbids this overwrite during category creation for non-admin bots.
  expect(BigInt(permissions.find(p => p.id === "bot")!.allow) & 268435456n).toBe(0n);
});
it("uses stable unique channel names for recovery", () => {
  expect(voiceRoomName(123, "A")).toBe("Time A - #123");
  expect(voiceRoomName(123, "A")).not.toBe(voiceRoomName(123, "B"));
});
it("accepts only verified provider user IDs, never profile names or identification IDs", () => {
  expect(verifiedDiscordId({ externalAccounts: [{ provider: "oauth_discord", providerUserId: "123456789012345678", verification: { status: "verified" } }] })).toBe("123456789012345678");
  for (const account of [
    { provider: "google", providerUserId: "123456789012345678", verification: { status: "verified" } },
    { provider: "discord", providerUserId: "123456789012345678", verification: { status: "unverified" } },
    { provider: "discord", providerUserId: "Sparkly", verification: { status: "verified" } },
  ]) expect(verifiedDiscordId({ externalAccounts: [account] })).toBeNull();
});
