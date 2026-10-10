// Run inside a trusted server container with the saved environment file; never logs secrets.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
Object.assign(process.env, parseEnv(readFileSync(process.argv[2], "utf8")));
const guild = "1542744377712181318";
async function api(path, method = "GET", body) {
  const response = await fetch(`https://discord.com/api/v10${path}`, { method,
    headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Discord HTTP ${response.status}`);
  return response.status === 204 ? null : response.json();
}
try {
  if (!process.env.DISCORD_BOT_TOKEN) throw new Error("Token missing");
  const bot = await api("/users/@me");
  const member = await api(`/guilds/${guild}/members/${bot.id}`);
  const roles = await api(`/guilds/${guild}/roles`);
  let role = roles.find(r => r.name === "BOT");
  // Never reuse a pre-existing privileged role with the same label.
  if (role && BigInt(role.permissions) !== 0n) throw new Error("Existing BOT role has permissions; manual review required");
  if (!role) role = await api(`/guilds/${guild}/roles`, "POST", { name: "BOT", permissions: "0", hoist: true, mentionable: false, color: 11102083 });
  if (!member.roles.includes(role.id)) await api(`/guilds/${guild}/members/${bot.id}/roles/${role.id}`, "PUT");
  console.log(JSON.stringify({ ok: true, bot: bot.username, botId: bot.id, guildId: guild, role: role.name, roleId: role.id }));
} catch (error) { console.error(error.message); process.exitCode = 1; }
