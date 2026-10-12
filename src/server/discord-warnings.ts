import type { PrismaClient } from "@prisma/client";
import { Client, Events, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, PermissionFlagsBits, SlashCommandBuilder, type Interaction } from "discord.js";
import { WARNING_MS, publicWarning, privateWarning } from "./warning-policy";

type Warning = { id: string; guildId: string; userId: string; moderatorId: string; privateMessage: string; createdAt: Date; expiresAt: Date; ban: boolean; applied: boolean; dmStatus: string | null; publicMessageId: string | null; expired: boolean };
const STAFF = PermissionFlagsBits.Administrator | PermissionFlagsBits.ModerateMembers | PermissionFlagsBits.BanMembers;

/** Commands only: no message-content or privileged member-list intents. */
export class DiscordWarnings {
  private client = new Client({ intents: [] });
  private timer?: ReturnType<typeof setInterval>;
  private busy = false;
  constructor(private db: PrismaClient, private token: string, private guild: string, private channel: string, private role: string) {}
  private async api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const r = await fetch(`https://discord.com/api/v10${path}`, {method, headers:{Authorization:`Bot ${this.token}`, "Content-Type":"application/json", "X-Audit-Log-Reason":encodeURIComponent("Sistema de advertências da moderação mosKlub")}, body:body===undefined?undefined:JSON.stringify(body), signal:AbortSignal.timeout(10_000)});
    if (method === "DELETE" && r.status === 404) return undefined as T;
    if (!r.ok) { const e = await r.json().catch(()=>({})); throw new Error(`Discord warning HTTP ${r.status} code ${e.code ?? 0}`); }
    return r.status===204 ? undefined as T : r.json();
  }
  async start() {
    this.client.once(Events.ClientReady, async ready => {
      try {
        // POST upserts this command only; do not overwrite other bot commands.
        await this.api(`/applications/${ready.application.id}/guilds/${this.guild}/commands`, "POST", new SlashCommandBuilder().setName("advertir").setDescription("Aplicar ⚪ por 7 dias; segunda advertência ativa causa ban permanente")
          .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o=>o.setName("jogador").setDescription("Jogador que receberá a advertência").setRequired(true)).toJSON());
        console.info("[warnings] /advertir disponível");
      } catch { console.error("[warnings] Falha ao registrar comando; verifique escopo applications.commands"); }
    });
    this.client.on(Events.InteractionCreate, i => { void this.interaction(i).catch(()=>console.error("[warnings] Falha no comando")); });
    await this.client.login(this.token);
    this.timer = setInterval(()=>void this.tick(), 20_000);
    void this.tick();
  }
  stop() { if (this.timer) clearInterval(this.timer); this.client.destroy(); }
  private async active(userId: string) {
    const [r] = await this.db.$queryRaw<{n:bigint}[]>`SELECT count(*) AS n FROM "DiscordWarning" WHERE "guildId"=${this.guild} AND "userId"=${userId} AND "expiresAt">NOW() AND NOT "expired"`;
    return Number(r.n);
  }
  private async interaction(i: Interaction) {
    if (!i.isChatInputCommand() && !i.isModalSubmit()) return;
    if (i.isChatInputCommand() && i.commandName!=="advertir") return;
    if (i.isModalSubmit() && !i.customId.startsWith("warning:")) return;
    if (i.guildId!==this.guild || !i.memberPermissions || !(i.memberPermissions.bitfield & STAFF)) {
      await i.reply({content:"Somente a moderação pode usar esse comando neste servidor.",flags:MessageFlags.Ephemeral}); return;
    }
    if (i.isChatInputCommand()) {
      const user = i.options.getUser("jogador",true);
      if (user.bot || user.id===i.user.id) { await i.reply({content:"Não é permitido advertir bots ou a si mesmo.",flags:MessageFlags.Ephemeral}); return; }
      const count = await this.active(user.id);
      const modal = new ModalBuilder().setCustomId(`warning:${user.id}:${count}`).setTitle(count ? "2ª advertência: BAN permanente" : "Advertência ⚪ por 7 dias");
      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(new TextInputBuilder().setCustomId("message").setLabel("Mensagem privada da equipe ao jogador").setStyle(TextInputStyle.Paragraph).setMaxLength(1500).setRequired(true)),
        new ActionRowBuilder<TextInputBuilder>().addComponents(new TextInputBuilder().setCustomId("confirm").setLabel(count ? "Digite BANIR para confirmar ban permanente" : "Digite ADVERTIR para confirmar").setStyle(TextInputStyle.Short).setRequired(true)));
      await i.showModal(modal); return;
    }
    const [,userId,expected] = i.customId.split(":");
    const message = i.fields.getTextInputValue("message").trim();
    if (!/^\d{17,20}$/.test(userId) || !message || i.fields.getTextInputValue("confirm").trim()!==(Number(expected)?"BANIR":"ADVERTIR")) {
      await i.reply({content:"Confirmação inválida. Nenhuma punição foi aplicada.",flags:MessageFlags.Ephemeral}); return;
    }
    await i.deferReply({flags:MessageFlags.Ephemeral});
    try {
      const guild = await this.client.guilds.fetch(this.guild);
      // With no Guilds intent the role cache is empty after login/restart.
      // Hydrate all roles before evaluating member permissions or hierarchy.
      await guild.roles.fetch();
      const member = await guild.members.fetch(userId);
      const bot = await guild.members.fetchMe();
      const actor = await guild.members.fetch(i.user.id);
      const warningRole = await guild.roles.fetch(this.role);
      const channel = await guild.channels.fetch(this.channel);
      if (member.roles.cache.has(this.role) && !(await this.active(userId))) throw new Error("legacy_warning");
      if (!(actor.permissions.bitfield & STAFF) || member.user.bot || member.id===actor.id || member.id===guild.ownerId || (member.permissions.bitfield & STAFF) || bot.roles.highest.comparePositionTo(member.roles.highest)<=0 || (!actor.permissions.has(PermissionFlagsBits.Administrator) && actor.roles.highest.comparePositionTo(member.roles.highest)<=0)) throw new Error("protected_member");
      if (!warningRole || bot.roles.highest.comparePositionTo(warningRole)<=0 || !bot.permissions.has([PermissionFlagsBits.ManageRoles,PermissionFlagsBits.BanMembers]) || !channel || !channel.permissionsFor(bot)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages])) throw new Error("missing_permissions");
      await this.db.$transaction(async tx => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${this.guild+":"+userId}))`;
        const existing = await tx.$queryRaw<Warning[]>`SELECT * FROM "DiscordWarning" WHERE "id"=${i.id}`;
        if (existing.length) return;
        const [count] = await tx.$queryRaw<{n:bigint}[]>`SELECT count(*) AS n FROM "DiscordWarning" WHERE "guildId"=${this.guild} AND "userId"=${userId} AND "expiresAt">NOW() AND NOT "expired"`;
        if (Number(count.n)!==Number(expected)) throw new Error("changed");
        const now = new Date(), until = new Date(now.getTime()+WARNING_MS), ban = Number(count.n)>0;
        await tx.$executeRaw`INSERT INTO "DiscordWarning" ("id","guildId","userId","moderatorId","privateMessage","createdAt","expiresAt","ban") VALUES (${i.id},${this.guild},${userId},${i.user.id},${message},${now},${until},${ban})`;
      });
      await this.tick();
      const [saved] = await this.db.$queryRaw<Warning[]>`SELECT * FROM "DiscordWarning" WHERE "id"=${i.id}`;
      await i.editReply({content: saved?.applied ? `${saved.ban?"Banimento permanente":"Advertência ⚪ de 7 dias"} aplicado. ${saved.dmStatus==="sent"?"Mensagem privada enviada.":saved.dmStatus==="blocked"?"⚠️ A DM está bloqueada; o bot não conseguiu entregar a mensagem privada.":"Mensagem privada pendente."} ${saved.publicMessageId?"Aviso público publicado.":"Aviso público pendente; o bot tentará novamente."}` : "Punição registrada e pendente de aplicação. O bot tentará novamente automaticamente; não envie outra advertência."});
    } catch (e) {
      const reason = e instanceof Error ? e.message : "failed";
      console.error("[warnings] comando não concluído", i.id, reason);
      await i.editReply({content: reason==="legacy_warning" ? "Esse jogador tem um warning manual sem prazo registrado no bot. A staff precisa revisar esse cargo antes de usar /advertir. Nenhuma punição registrada." : reason==="changed" ? "O estado de advertências mudou. Abra /advertir novamente para conferir se haverá banimento." : reason==="protected_member" ? "Jogador protegido ou acima da hierarquia permitida. Nenhuma punição registrada." : reason==="missing_permissions" ? "Faltam permissões ou hierarquia do bot para cargos, banimento ou canal. Nenhuma punição registrada." : "Não foi possível concluir. Verifique o estado antes de tentar novamente."});
    }
  }
  async tick() {
    if (this.busy) return;
    this.busy=true;
    try {
      await this.db.$transaction(async tx => {
        const [lock] = await tx.$queryRaw<{locked:boolean}[]>`SELECT pg_try_advisory_xact_lock(1558871917) AS locked`;
        if (!lock.locked) return;
        const rows = await tx.$queryRaw<Warning[]>`SELECT * FROM "DiscordWarning" WHERE "guildId"=${this.guild} AND NOT "expired" AND (NOT "applied" OR "dmStatus" IS NULL OR "publicMessageId" IS NULL OR "expiresAt"<=NOW()) ORDER BY "createdAt" LIMIT 5`;
        for (const w of rows) {
          try {
            if (w.expiresAt.getTime()<=Date.now() && !w.ban) {
              const [other] = await tx.$queryRaw<{n:bigint}[]>`SELECT count(*) AS n FROM "DiscordWarning" WHERE "guildId"=${this.guild} AND "userId"=${w.userId} AND "expiresAt">NOW() AND NOT "expired"`;
              if (!Number(other.n)) await this.api(`/guilds/${this.guild}/members/${w.userId}/roles/${this.role}`,"DELETE");
              if (w.publicMessageId) await this.api(`/channels/${this.channel}/messages/${w.publicMessageId}`,"PATCH",{content:publicWarning(w.userId,w.expiresAt,false,true),allowed_mentions:{parse:[]}});
              await tx.$executeRaw`UPDATE "DiscordWarning" SET "expired"=true WHERE "id"=${w.id}`; continue;
            }
            if (!w.dmStatus) {
              try {
                const dm = await this.api<{id:string}>("/users/@me/channels","POST",{recipient_id:w.userId});
                await this.api(`/channels/${dm.id}/messages`,"POST",{content:privateWarning(w.privateMessage,w.expiresAt,w.ban),allowed_mentions:{parse:[]},nonce:w.id,enforce_nonce:true});
                await tx.$executeRaw`UPDATE "DiscordWarning" SET "dmStatus"='sent' WHERE "id"=${w.id}`;
              } catch (e) {
                // DM delivery is independent of the moderation action. Discord
                // can reject it even when the target is still a guild member.
                if (e instanceof Error && /code (50007|50278)\b/.test(e.message)) {
                  await tx.$executeRaw`UPDATE "DiscordWarning" SET "dmStatus"='blocked' WHERE "id"=${w.id}`;
                } else {
                  console.error("[warnings] DM pendente", w.id, e instanceof Error ? e.message : "failed");
                }
              }
            }
            if (!w.applied) {
              if (w.ban) await this.api(`/guilds/${this.guild}/bans/${w.userId}`,"PUT",{delete_message_seconds:0});
              else await this.api(`/guilds/${this.guild}/members/${w.userId}/roles/${this.role}`,"PUT");
              await tx.$executeRaw`UPDATE "DiscordWarning" SET "applied"=true WHERE "id"=${w.id}`;
            }
            if (!w.publicMessageId) {
              // Discord deduplicates across channels for the same author.
              // Keep the legacy DM nonce stable; public delivery needs its own key.
              const post = await this.api<{id:string}>(`/channels/${this.channel}/messages`,"POST",{content:publicWarning(w.userId,w.expiresAt,w.ban),allowed_mentions:{parse:[],users:[w.userId]},nonce:`pub:${w.id}`,enforce_nonce:true});
              await tx.$executeRaw`UPDATE "DiscordWarning" SET "publicMessageId"=${post.id} WHERE "id"=${w.id}`;
            }
            // Preserve retries for transient DM failures, including after a ban.
            if (w.ban) await tx.$executeRaw`UPDATE "DiscordWarning" SET "expired"=("dmStatus" IS NOT NULL) WHERE "id"=${w.id}`;
          } catch (e) { console.error("[warnings] entrega pendente", w.id, e instanceof Error ? e.message : "failed"); }
        }
      },{timeout:60_000});
    } catch { console.error("[warnings] Falha no processamento; nova tentativa em 20s"); }
    finally { this.busy=false; }
  }
}
