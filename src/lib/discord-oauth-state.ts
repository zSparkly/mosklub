import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function makeDiscordState(userId: string, sessionId: string, secret: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ userId, sessionId, expires: now + 600_000, nonce: randomBytes(32).toString("hex") })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("hex")}`;
}
export function validDiscordState(state: string, cookie: string | undefined, userId: string, sessionId: string, secret: string, now = Date.now()) {
  if (!cookie || state !== cookie || state.length > 2000) return false;
  try {
    const [payload, signature, extra] = state.split(".");
    if (extra || !/^[a-f0-9]{64}$/.test(signature)) return false;
    const expected = createHmac("sha256", secret).update(payload).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.userId === userId && data.sessionId === sessionId && data.expires > now && data.expires <= now + 600_000;
  } catch { return false; }
}
