// Uso: pnpm bots -- --n 11 [--url http://localhost:4000] [--win A|B|split]   (split = metade vota A, metade B)
// No container: node dist/bots.mjs --n 11 --url http://localhost:4000
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { io } from "socket.io-client";
import { teamOf, unlockAt } from "@/lib/game/match";
import { isActive, type LiveState } from "@/lib/game/types";

const { values } = parseArgs({
  args: process.argv.slice(2).filter((a) => a !== "--"),
  options: { n: { type: "string", default: "11" }, url: { type: "string", default: "http://localhost:4000" }, win: { type: "string", default: "A" } },
});
const secret = process.env.RT_BOT_SECRET ?? "";
if (secret.length < 32) throw new Error("RT_BOT_SECRET (32+ chars) é obrigatório");

const ids = Array.from({ length: Number(values.n) }, (_, i) => `bot-${String(i + 1).padStart(2, "0")}`);
async function seedBots() {
  const db = new PrismaClient();
  for (const [i, id] of ids.entries()) {
    await db.player.upsert({
      where: { id },
      update: {},
      create: { id, isBot: true, name: `Bot${String(i + 1).padStart(2, "0")}`, rank: "diamond", rankScore: 1000 },
    });
  }
  await db.$disconnect();
}
const print = readFileSync("scripts/fixtures/print.webp");
const firstBot = (list: string[]) => list.find((p) => p.startsWith("bot-"));

function connectBot(id: string) {
  const token = `bot:${secret}:${id}`;
  const s = io(values.url, { path: "/rt/socket.io", auth: { token }, transports: ["websocket"] });
  const done = new Set<string>();
  const once = (key: string, fn: () => unknown, delay = 1000 + Math.random() * 3000) => {
    if (done.has(key)) return;
    done.add(key);
    setTimeout(fn, Math.max(delay, 0));
  };
  s.on("connect_error", (e) => console.error(`[${id}]`, e.message));
  s.on("state", (st: LiveState) => {
    const m = st.match;
    // Um bot por time fala no lobby e no fim, pra sala de teste não ficar muda.
    const speaker = m && firstBot(m.teams[teamOf(m, id) ?? "A"]) === id;
    if (m && speaker && m.status === "LOBBY_CREATING") once(`hi:${m.id}`, () => s.emit("match:chat", "gl hf"));
    if (m && speaker && m.status === "COMPLETED") once(`gg:${m.id}`, () => s.emit("match:chat", "gg wp"), 300);
    if ((!m || !isActive(m.status)) && !st.queue && st.me.cooldownUntil < st.now) return once(`q:${m?.id ?? "-"}`, () => s.emit("queue:join"));
    if (!m) return;
    if (m.status === "READY_CHECK" && !m.readyIds.includes(id)) return once(`r:${m.id}`, () => s.emit("match:accept"));
    if (m.status === "MAP_VETO" && teamOf(m, id) === m.vetoTurn && firstBot(m.teams[m.vetoTurn]) === id) {
      const left = m.maps.filter((x) => !m.vetoes.some((v) => v.map === x));
      return once(`v:${m.id}:${m.vetoes.length}`, () => s.emit("match:veto", left[Math.floor(Math.random() * left.length)]));
    }
    if (m.status === "LOBBY_CREATING" && m.hostId === id) {
      return once(`c:${m.id}`, () => s.emit("match:code", `MSK-${1000 + Math.floor(Math.random() * 9000)}`));
    }
    if (m.status === "IN_PROGRESS") {
      const wait = unlockAt(m) - st.now + 1000 + Math.random() * 3000;
      const team = values.win === "split" ? (Number(id.slice(-2)) % 2 ? "A" : "B") : values.win;
      once(`vote:${m.id}`, () => s.emit("match:vote", team), wait);
      if (firstBot(m.playerIds) === id) {
        once(
          `e:${m.id}`,
          () => fetch(`${values.url}/rt/evidence`, { method: "POST", headers: { authorization: `Bearer ${token}` }, body: new Uint8Array(print) }),
          wait,
        );
      }
    }
  });
}
void seedBots().then(() => {
  ids.forEach(connectBot);
  console.log(`[bots] ${ids.length} conectando em ${values.url}`);
});
