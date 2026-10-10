import { db } from "@/lib/db/client";
import { createGameServer } from "./app";
import { makeVerify } from "./auth";
import { DiscordVoice } from "./discord-voice";
const voice = process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_GUILD_ID
  ? new DiscordVoice(db, process.env.DISCORD_BOT_TOKEN, process.env.DISCORD_GUILD_ID) : null;

const srv = createGameServer({
  db,
  verify: makeVerify(db),
  uploadDir: process.env.UPLOAD_DIR ?? "./uploads",
  corsOrigin: process.env.RT_CORS_ORIGIN,
  lockMs: process.env.RT_LOCK_MS ? Number(process.env.RT_LOCK_MS) : undefined,
});
const port = Number(process.env.RT_PORT ?? 4000);
void srv.hub.boot().then(() => {
  srv.http.listen(port, () => console.log(`[game] ouvindo em :${port}`));
  voice?.start();
  setInterval(() => srv.hub.step(Date.now()).catch((e) => console.error("[game] step", e)), 1000);
});
process.on("SIGTERM", async () => {
  voice?.stop();
  srv.io.close();
  await srv.hub.flush();
  await db.$disconnect();
  process.exit(0);
});
