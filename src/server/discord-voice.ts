import type { PrismaClient } from "@prisma/client";
import { discordIdFor } from "@/lib/discord-account";
import type { LiveMatch, Team } from "@/lib/game/types";
import { fromRow } from "@/lib/db/matches";

export const VOICE_ACCESS = (1024n | 1048576n | 2097152n).toString();
// Manage Roles is inherited from the bot's guild role. Discord rejects an
// explicit Manage Roles overwrite when creating a category with a non-admin bot.
const BOT_ACCESS = (BigInt(VOICE_ACCESS) | 16n).toString();
const VOICE_STATUSES = ["MAP_VETO", "LOBBY_CREATING", "IN_PROGRESS"];
type Channel = { id: string; type: number; guild_id: string; parent_id?: string; name: string; user_limit?: number; permission_overwrites?: { id: string; type: number; allow: string; deny: string }[] };
type Room = { matchId: string; team: Team; guildId: string; categoryId: string; channelId: string | null; memberIds: string[] };
export function voicePermissions(guild: string, bot: string, members: string[]) {
  return [
    { id: guild, type: 0, allow: "1024", deny: (1048576n | 2097152n).toString() },
    { id: bot, type: 1, allow: BOT_ACCESS, deny: "0" },
    ...[...new Set(members)].filter(id => id !== bot).map(id => ({ id, type: 1, allow: VOICE_ACCESS, deny: "0" })),
  ];
}
export function voiceRoomName(number: number | string, team: Team) { return `Time ${team} - #${number}`; }

/** REST-only bot: no message content, presence, or member-list intents. */
export class DiscordVoice {
  private busy = false;
  private stopped = false;
  private cooldown = 0;
  private timer?: ReturnType<typeof setInterval>;
  constructor(private db: PrismaClient, private token: string, private guild: string) {}
  private async request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const response = await fetch(`https://discord.com/api/v10${path}`, {
      method, headers: { Authorization: `Bot ${this.token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 429) {
      const retry = await response.json().catch(() => ({}));
      this.cooldown = Date.now() + Math.max(15_000, Number(retry.retry_after ?? 15) * 1000);
      throw new Error("Discord rate limit");
    }
    if (response.status === 404 && method === "DELETE") return undefined as T;
    if (response.status === 404 && method === "GET" && path.includes("/members/")) return null as T;
    if (!response.ok) {
      const failure = await response.json().catch(() => ({}));
      const code = Number.isInteger(failure.code) ? failure.code : 0;
      throw new Error(`Discord HTTP ${response.status} code ${code} (${method} ${path.replace(/\d+/g, ":id")})`);
    }
    return response.status === 204 ? undefined as T : await response.json();
  }
  start() { void this.tick(); this.timer = setInterval(() => void this.tick(), 15_000); }
  stop() { this.stopped = true; if (this.timer) clearInterval(this.timer); }
  async tick() {
    if (this.busy || this.stopped || Date.now() < this.cooldown) return;
    this.busy = true;
    try {
      await this.db.$transaction(async tx => {
        const [lock] = await tx.$queryRaw<{ locked: boolean }[]>`SELECT pg_try_advisory_xact_lock(1558414956) AS locked`;
        if (!lock.locked) return;
        const bot = await this.request<{ id: string }>("/users/@me");
        const channels = await this.request<Channel[]>(`/guilds/${this.guild}/channels`);
        const rows = await tx.match.findMany({ where: { status: { in: VOICE_STATUSES as never } } });
        const active = new Set(rows.map(m => m.id));
        const owned = (c: Channel) => c.permission_overwrites?.some(o => o.id === bot.id && o.type === 1 && (BigInt(o.allow) & 16n) !== 0n);
        // Recover channels created remotely before a response/DB transaction was lost.
        for (const channel of channels) {
          const name = /^Time [AB] - #(\d+|[0-9a-f-]{36})$/.exec(channel.name);
          const parent = channels.find(c => c.id === channel.parent_id && c.type === 4 && c.name === "mosKlub — Partidas" && owned(c));
          if (!name || channel.type !== 2 || !parent || !owned(channel) || active.has(name[1])) continue;
          const match = await tx.match.findUnique({ where: /^\d+$/.test(name[1]) ? { number: Number(name[1]) } : { id: name[1] } });
          if (match && !VOICE_STATUSES.includes(match.status)) await this.request(`/channels/${channel.id}`, "DELETE");
        }
        const old = await tx.$queryRaw<Room[]>`SELECT * FROM "DiscordVoiceRoom"`;
        for (const room of old) {
          if (active.has(room.matchId)) continue;
          // Never delete channels from a different server/configuration or with changed ownership.
          if (room.guildId !== this.guild) continue;
          const match = await tx.match.findUnique({ where: { id: room.matchId } });
          const channel = channels.find(c => c.id === room.channelId || (!room.channelId && (c.name === voiceRoomName(match?.number ?? room.matchId, room.team) || c.name === voiceRoomName(room.matchId, room.team)) && c.parent_id === room.categoryId));
          if (channel) {
            if (channel.type !== 2 || channel.parent_id !== room.categoryId || !owned(channel)) throw new Error("Discord room ownership mismatch");
            await this.request(`/channels/${channel.id}`, "DELETE");
          }
          await tx.$executeRaw`DELETE FROM "DiscordVoiceRoom" WHERE "matchId"=${room.matchId} AND "team"=${room.team}`;
        }
        if (!rows.length) return;
        let category = channels.find(c => c.type === 4 && c.name === "mosKlub — Partidas" && owned(c));
        if (!category) {
          category = await this.request<Channel>(`/guilds/${this.guild}/channels`, "POST", {
            name: "mosKlub — Partidas", type: 4, permission_overwrites: voicePermissions(this.guild, bot.id, []),
          });
        } else {
          const everyone = category.permission_overwrites?.find(o => o.id === this.guild && o.type === 0);
          if (everyone?.allow !== "1024" || everyone?.deny !== (1048576n | 2097152n).toString()) {
            await this.request(`/channels/${category.id}/permissions/${this.guild}`, "PUT", {
              type: 0, allow: "1024", deny: (1048576n | 2097152n).toString(),
            });
          }
        }
        for (const row of rows) {
          const m = fromRow(row);
          const players = await tx.player.findMany({ where: { id: { in: m.playerIds } } });
          const identities = new Map<string, string>();
          for (const p of players) {
            if (!p.clerkId || p.isBot) continue;
            const id = await discordIdFor(p.clerkId);
            if (p.discordId !== id) await tx.player.update({ where: { id: p.id }, data: { discordId: id } });
            if (id && await this.request(`/guilds/${this.guild}/members/${id}`)) identities.set(p.id, id);
          }
          for (const team of ["A", "B"] as const) {
            const ids = m.teams[team].map(id => identities.get(id)).filter((id): id is string => !!id);
            if (ids.length > 6) throw new Error("Invalid Discord team size");
            await tx.$executeRaw`INSERT INTO "DiscordVoiceRoom" ("matchId","team","guildId","categoryId") VALUES (${m.id},${team},${this.guild},${category.id}) ON CONFLICT DO NOTHING`;
            const [saved] = await tx.$queryRaw<Room[]>`SELECT * FROM "DiscordVoiceRoom" WHERE "matchId"=${m.id} AND "team"=${team}`;
            if (saved.guildId !== this.guild || saved.categoryId !== category.id) throw new Error("Discord room configuration mismatch");
            let channel = channels.find(c => saved.channelId ? c.id === saved.channelId : (c.name === voiceRoomName(row.number, team) || c.name === voiceRoomName(m.id, team)) && c.parent_id === category.id && owned(c));
            const payload = { name: voiceRoomName(row.number, team), type: 2, parent_id: category.id, user_limit: 6, permission_overwrites: voicePermissions(this.guild, bot.id, ids) };
            if (!channel) channel = await this.request<Channel>(`/guilds/${this.guild}/channels`, "POST", payload);
            else {
              if (channel.type !== 2 || channel.parent_id !== category.id || !owned(channel)) throw new Error("Discord room ownership mismatch");
              const normalize = (list: { id: string; type: number; allow: string; deny: string }[]) => JSON.stringify(list.map(o => `${o.id}:${o.type}:${o.allow}:${o.deny}`).sort());
              if (channel.name !== payload.name || normalize(channel.permission_overwrites ?? []) !== normalize(payload.permission_overwrites) || channel.user_limit !== 6) {
                await this.request(`/channels/${channel.id}`, "PATCH", {name:payload.name,parent_id:payload.parent_id,user_limit:payload.user_limit,permission_overwrites:payload.permission_overwrites});
              }
            }
            await tx.$executeRaw`UPDATE "DiscordVoiceRoom" SET "channelId"=${channel.id},"memberIds"=${JSON.stringify(ids)}::jsonb WHERE "matchId"=${m.id} AND "team"=${team}`;
          }
        }
      }, { timeout: 120_000, maxWait: 5000 });
    } catch (error) {
      // Only controlled error labels: never log tokens or remote response bodies.
      console.error("[discord-voice]", error instanceof Error && error.message.startsWith("Discord") ? error.message : "Synchronization failed; retrying");
    } finally { this.busy = false; }
  }
}
