import { db } from "@/lib/db/client";
import { createGameServer } from "./app";
import { makeVerify } from "./auth";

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
  setInterval(() => srv.hub.step(Date.now()).catch((e) => console.error("[game] step", e)), 1000);
});
process.on("SIGTERM", async () => {
  srv.io.close();
  await srv.hub.flush();
  await db.$disconnect();
  process.exit(0);
});
