import { expect, it } from "vitest";
import { voicePermissions, VOICE_ACCESS, voiceRoomName } from "./discord-voice";
import { verifiedDiscordId } from "@/lib/discord-account";

it("denies public access and grants only the bot and this team's members", () => {
  const permissions = voicePermissions("guild", "bot", ["a", "b", "a"]);
  expect(permissions[0]).toEqual({ id: "guild", type: 0, allow: "0", deny: VOICE_ACCESS });
  expect(permissions.filter(p => p.type === 1).map(p => p.id)).toEqual(["bot", "a", "b"]);
  expect(permissions.find(p => p.id === "a")?.allow).toBe(VOICE_ACCESS);
  expect(permissions.some(p => p.id === "opponent")).toBe(false);
  // Discord forbids this overwrite during category creation for non-admin bots.
  expect(BigInt(permissions.find(p => p.id === "bot")!.allow) & 268435456n).toBe(0n);
});
it("uses stable unique channel names for recovery", () => {
  expect(voiceRoomName("match-123", "A")).toBe("Time A - #match-123");
  expect(voiceRoomName("match-123", "A")).not.toBe(voiceRoomName("match-123", "B"));
});
it("accepts only verified provider user IDs, never profile names or identification IDs", () => {
  expect(verifiedDiscordId({ externalAccounts: [{ provider: "oauth_discord", providerUserId: "123456789012345678", verification: { status: "verified" } }] })).toBe("123456789012345678");
  for (const account of [
    { provider: "google", providerUserId: "123456789012345678", verification: { status: "verified" } },
    { provider: "discord", providerUserId: "123456789012345678", verification: { status: "unverified" } },
    { provider: "discord", providerUserId: "Sparkly", verification: { status: "verified" } },
  ]) expect(verifiedDiscordId({ externalAccounts: [account] })).toBeNull();
});
