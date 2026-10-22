import { randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { applyQuitPenalty, pointsOf, recordCompletion } from "@/lib/db/ledger";
import { discordIdFor, discordRequired } from "@/lib/discord-account";
import { unlinkDiscord } from "@/lib/discord-unlink";
import { insertMatch, loadActive, saveMatch } from "@/lib/db/matches";
import { currentSeason, toPublic } from "@/lib/db/queries";
import * as M from "@/lib/game/match";
import { mmScore } from "@/lib/game/matchmaking";
import { findMatch, pairKey, type QueueEntry } from "@/lib/game/queue";
import { readyRequeue } from "@/lib/game/party-queue";
import { resetVerification } from "@/lib/db/reverify";
import type { MapExposure } from "@/lib/game/map-rotation";
import { canDodge, dodgeCost, sanctionMs, recentSanctions, SANCTION_WINDOW_MS } from "@/lib/game/dodge";
import { recordDodge, type RequeueTicket } from "@/lib/db/dodge";
import { isActive, type ChatLine, type LiveMatch, type LiveState, type PublicPlayer, type Team } from "@/lib/game/types";
import { viewFor } from "@/lib/game/view";
import { validRoles, PLAYER_ROLES } from "@/lib/game/player-roles";

export type Emit = (
  playerId: string,
  event:
    | "state"
    | "chat"
    | "notice"
    | "verification:reset"
    | "duo",
  payload: unknown,
) => void;

export type JoinError =
  | "roles_required"
  | "verification_required"
  | "duo_points_gap"
  | "discord_required"
  | "busy"
  | "banned"
  | "cooldown";

export type DuoError =
  | "duo_points_gap"
  | "self"
  | "not_friends"
  | "offline"
  | "busy"
  | "already_in_party"
  | "invite_pending"
  | "not_invited"
  | "not_in_party";

export type DuoInvite = {
  fromId: string;
  toId: string;
  createdAt: number;
};

export type DuoParty = {
  id: string;
  leaderId: string;
  memberIds: [string, string];
  createdAt: number;
};

export type DuoState = {
  incoming: DuoInvite | null;
  outgoing: DuoInvite | null;
  party: DuoParty | null;
};

// ponytail: tudo em memória, num processo só. Pra rodar 2+ instâncias do game, fila e partidas vão pro Redis.
export class Hub {
  private queue = new Map<string, QueueEntry>();
  private active = new Map<string, LiveMatch>();
  private seat = new Map<string, string>();
  private last = new Map<string, LiveMatch>();
  private entries = new Map<string, QueueEntry[]>();
  private people = new Map<string, PublicPlayer>();
  private points = new Map<string, number>();
  private cooldown = new Map<string, number>();
  private sanctions = new Map<string, number[]>();
  private recentSanctionTimes(pid: string, now: number) {
    const recent = recentSanctions(this.sanctions.get(pid) ?? [], now);
    this.sanctions.set(pid, recent);
    return recent;
  }
  private dodgeTickets = new Map<string, RequeueTicket>();
  private dodging = new Set<string>();
  private joining = new Set<string>();
  private leftWhileJoining = new Set<string>();
 private offline = new Set<string>();
  private online = new Set<string>();
  async friendPresence(pid:string) {
    const friendships=await this.db.friendship.findMany({where:{status:"ACCEPTED",OR:[{userAId:pid},{userBId:pid}]},select:{userAId:true,userBId:true}});
    return friendships.map(f=>f.userAId===pid?f.userBId:f.userAId).filter(id=>this.online.has(id));
  }

  private duoInvites =
    new Map<string, DuoInvite>();

  private duoParties =
    new Map<string, DuoParty>();

  private partyByPlayer =
    new Map<string, string>();

  private chatAt =
    new Map<string, number>();
    private chain = new Map<string, Promise<unknown>>();
  private stepping = false;
  private recentLobbies: { ids: string[]; at: number }[] = [];
  private mapHistory: MapExposure[] = [];
  private badgeRefreshAt = 0;

    constructor(
      private db: PrismaClient,
      private emit: Emit,
      private lockMs = M.LOCK_MS,
    ) {}

  async boot() {
    const sanctionCutoff = new Date(Date.now() - SANCTION_WINDOW_MS);
    for (const row of await this.db.$queryRaw<{ playerId: string; issuedAt: Date }[]>`SELECT "playerId", "issuedAt" FROM "QueueSanction" WHERE "issuedAt">${sanctionCutoff}`) {
      if (row.playerId && row.issuedAt) this.sanctions.set(row.playerId, [...(this.sanctions.get(row.playerId) ?? []), new Date(row.issuedAt).getTime()]);
    }
    for (const row of await this.db.$queryRaw<RequeueTicket[]>`SELECT * FROM "DodgeRequeue"`) this.dodgeTickets.set(row.playerId, row);
    for (const p of await this.db.player.findMany({where: {cooldownUntil: {gt: new Date()}}, select: {id: true, cooldownUntil: true}})) {
      if (p.cooldownUntil) this.cooldown.set(p.id, p.cooldownUntil.getTime());
    }
    const savedParties = await this.db.$queryRaw<{ state: DuoParty }[]>`SELECT DISTINCT ON ("partyId") "state" FROM "DuoMembership"`;
    for (const {state: party} of savedParties) {
      this.duoParties.set(party.id, party);
      for (const pid of party.memberIds) this.partyByPlayer.set(pid, party.id);
    }
    const recent = await this.db.match.findMany({
      where: { status: { in: ["COMPLETED", "IN_PROGRESS", "UNDER_REVIEW"] } },
      orderBy: { createdAt: "desc" }, take: 100, include: { seats: { select: { playerId: true } } },
    });
    this.recentLobbies = recent.reverse().map(m => ({ ids: m.seats.map(seat => seat.playerId), at: m.createdAt.getTime() }));
    const mapRows = await this.db.match.findMany({ orderBy: [{createdAt:"desc"},{id:"desc"}], take:200, select:{id:true,state:true} });
    this.mapHistory = mapRows.reverse().flatMap(row => {
      const m = row.state as unknown as LiveMatch;
      return Array.isArray(m?.maps) && m.maps.length === 3 && Array.isArray(m.playerIds) ? [{id:row.id,playerIds:m.playerIds,maps:m.maps}] : [];
    });
    const ms = await loadActive(this.db);
    const ids = [...new Set(ms.flatMap((m) => m.playerIds))];
    for (const p of await this.db.player.findMany({ where: { id: { in: ids } } })) this.people.set(p.id, toPublic(p));
    for (const m of ms) this.track(m);
  }

  flush() {
    return Promise.all(this.chain.values());
  }

  current(pid: string) {
    const id = this.seat.get(pid);
    return id ? this.active.get(id) : undefined;
  }

  async unlinkDiscord(pid: string) {
    if (this.queue.has(pid) || this.joining.has(pid) || this.seat.has(pid)) return "busy";
    this.joining.add(pid);
    try { return await unlinkDiscord(this.db, pid); }
    finally { this.joining.delete(pid); }
  }

  async join(
  pid: string,
  now: number,
): Promise<JoinError | null> {
  /**
   * Convite pendente continua bloqueando
   * entrada na fila.
   */
  if (this.hasPendingDuo(pid)) {
    return "busy";
  }

  /**
   * Se estiver em Duo, qualquer um dos
   * dois membros pode iniciar a fila.
   *
   * O servidor coloca os dois juntos.
   */
  const partyId =
    this.partyByPlayer.get(pid);

  if (partyId) {
    const party =
      this.duoParties.get(
        partyId,
      );

    if (!party) {
      /**
       * Estado inconsistente não deve
       * permitir uma fila solo acidental.
       */
      this.partyByPlayer.delete(
        pid,
      );

      return "busy";
    }

    return this.joinDuo(
      party,
      now,
    );
  }

  /**
   * Daqui para baixo permanece
   * o fluxo Solo original.
   */
  if (
    this.queue.has(pid) ||
    this.joining.has(pid) ||
    this.seat.has(pid)
  ) {
    return "busy";
  }

  if (
    (this.cooldown.get(pid) ??
      0) > now
  ) {
    return "cooldown";
  }

  this.joining.add(pid);
  this.leftWhileJoining.delete(
    pid,
  );

  try {
    const p =
      await this.db.player.findUniqueOrThrow(
        {
          where: {
            id: pid,
          },
        },
      );

    if (!p.isBot && p.verificationStatus && p.verificationStatus !== "APPROVED") return "verification_required";
    if (!p.isBot && !validRoles(p.playRoles?.length ? p.playRoles : [p.playRole])) return "roles_required";
    if (discordRequired() && !p.isBot && (!p.clerkId || !await discordIdFor(p.clerkId))) return "discord_required";
    if (
      p.bannedUntil &&
      p.bannedUntil.getTime() >
        now
    ) {
      return "banned";
    }

    if (
      p.cooldownUntil &&
      p.cooldownUntil.getTime() >
        now
    ) {
      return "cooldown";
    }

    const season =
      await currentSeason(
        this.db,
      );

    const points =
      await pointsOf(
        this.db,
        season.id,
        pid,
      );

    this.people.set(
      pid,
      toPublic(p),
    );

    this.points.set(
      pid,
      points,
    );

    if (
      this.leftWhileJoining.delete(
        pid,
      )
    ) {
      this.joining.delete(
        pid,
      );

      this.push(
        pid,
        now,
      );

      return null;
    }

    this.queue.set(pid, {
      playerId: pid,

      mm: mmScore({
        tags: p.tags,
        rankScore:
          p.rankScore,

        points,

        matchesPlayed:
          p.matchesPlayed,
      }),

      rankScore:
        p.rankScore,

      joinedAt: now,
      playRoles: p.isBot ? PLAYER_ROLES : p.playRoles?.length ? p.playRoles : [p.playRole],
    });

    this.last.delete(pid);
  } finally {
    this.joining.delete(pid);
  }

  this.push(
    pid,
    now,
  );

  return null;
}


  leave(
  pid: string,
  now: number,
) {
  /**
   * Primeiro tenta descobrir a party
   * pela própria entry da fila.
   *
   * Isso continua funcionando mesmo
   * se algum estado de party mudar.
   */
  const queuedEntry =
    this.queue.get(pid);

  const partyId =
    queuedEntry?.partyId ??
    this.partyByPlayer.get(
      pid,
    );

  if (partyId) {
    const party =
      this.duoParties.get(
        partyId,
      );

    const members =
      new Set<string>();

    if (party) {
      for (
        const memberId
        of party.memberIds
      ) {
        members.add(
          memberId,
        );
      }
    }

    /**
     * Também olha diretamente as entries
     * da fila para não deixar uma metade
     * órfã em caso de estado inconsistente.
     */
    for (
      const entry
      of this.queue.values()
    ) {
      if (
        entry.partyId ===
        partyId
      ) {
        members.add(
          entry.playerId,
        );
      }
    }

    members.add(pid);

    let queueChanged =
      false;

    for (
      const memberId
      of members
    ) {
      if (
        this.joining.has(
          memberId,
        )
      ) {
        this.leftWhileJoining.add(
          memberId,
        );
      }

      if (
        this.queue.delete(
          memberId,
        )
      ) {
        queueChanged =
          true;
      }
    }

    if (queueChanged) {
      for (
        const memberId
        of members
      ) {
        this.push(
          memberId,
          now,
        );
      }
    }

    return;
  }

  /**
   * Solo.
   */
  if (
    this.joining.has(pid)
  ) {
    this.leftWhileJoining.add(
      pid,
    );
  }

  if (
    this.queue.delete(pid)
  ) {
    this.push(
      pid,
      now,
    );
  }
}

  /** O transporte avisa quando o jogador fica sem nenhuma aba aberta. */
  setOnline(
    pid: string,
    online: boolean,
  ) {
    if (online) {
      this.offline.delete(pid);
      this.online.add(pid);
      return;
    }

    this.offline.add(pid);
    this.online.delete(pid);
  }
  private async duoPointsAllowed(a: string, b: string) {
    const season = await currentSeason(this.db);
    const [x, y] = await Promise.all([pointsOf(this.db, season.id, a), pointsOf(this.db, season.id, b)]);
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 250;
  }

  async duoInvite(
  pid: string,
  targetId: string,
  now: number,
): Promise<DuoError | null> {
  if (pid === targetId) {
    return "self";
  }

  if (
    this.partyByPlayer.has(pid) ||
    this.partyByPlayer.has(targetId)
  ) {
    return "already_in_party";
  }

  if (
    this.busyForDuo(pid) ||
    this.busyForDuo(targetId)
  ) {
    return "busy";
  }

  if (!this.online.has(targetId)) {
    return "offline";
  }

  if (
    this.hasPendingDuo(pid) ||
    this.hasPendingDuo(targetId)
  ) {
    return "invite_pending";
  }

  const [userAId, userBId] =
    pid < targetId
      ? [pid, targetId]
      : [targetId, pid];

  const friendship =
    await this.db.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
      select: {
        status: true,
      },
    });

  if (
    friendship?.status !==
    "ACCEPTED"
  ) {
    return "not_friends";
  }

  if (!await this.duoPointsAllowed(pid, targetId)) return "duo_points_gap";

  // Confere novamente depois do await.
  if (!this.online.has(targetId)) {
    return "offline";
  }

  if (
    this.partyByPlayer.has(pid) ||
    this.partyByPlayer.has(targetId)
  ) {
    return "already_in_party";
  }

  if (
    this.busyForDuo(pid) ||
    this.busyForDuo(targetId)
  ) {
    return "busy";
  }

  if (
    this.hasPendingDuo(pid) ||
    this.hasPendingDuo(targetId)
  ) {
    return "invite_pending";
  }

  const invite: DuoInvite = {
    fromId: pid,
    toId: targetId,
    createdAt: now,
  };

  this.duoInvites.set(
    targetId,
    invite,
  );

  this.pushDuo(pid);
  this.pushDuo(targetId);

  return null;
}

async duoAccept(
  pid: string,
  now: number,
): Promise<DuoError | null> {
  const invite =
    this.duoInvites.get(pid);

  if (!invite) {
    return "not_invited";
  }

  // Remove imediatamente para impedir
  // dois accepts simultâneos em abas diferentes.
  this.duoInvites.delete(pid);

  const inviterId =
    invite.fromId;

  if (
    !this.online.has(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "offline";
  }

  if (
    this.partyByPlayer.has(pid) ||
    this.partyByPlayer.has(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "already_in_party";
  }

  if (
    this.busyForDuo(pid) ||
    this.busyForDuo(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "busy";
  }

  const [userAId, userBId] =
    pid < inviterId
      ? [pid, inviterId]
      : [inviterId, pid];

  const friendship =
    await this.db.friendship.findUnique({
      where: {
        userAId_userBId: {
          userAId,
          userBId,
        },
      },
      select: {
        status: true,
      },
    });

  if (
    friendship?.status !==
    "ACCEPTED"
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "not_friends";
  }

  if (!await this.duoPointsAllowed(pid, inviterId)) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "duo_points_gap";
  }

  // Pode ter mudado enquanto o banco respondia.
  if (
    !this.online.has(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "offline";
  }

  if (
    this.partyByPlayer.has(pid) ||
    this.partyByPlayer.has(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "already_in_party";
  }

  if (
    this.busyForDuo(pid) ||
    this.busyForDuo(inviterId)
  ) {
    this.pushDuo(pid);
    this.pushDuo(inviterId);
    return "busy";
  }

  const party: DuoParty = {
    id: randomUUID(),
    leaderId: inviterId,
    memberIds: [
      inviterId,
      pid,
    ],
    createdAt: now,
  };

  await this.db.$executeRaw`INSERT INTO "DuoMembership" ("playerId", "partyId", "state") VALUES (${inviterId}, ${party.id}, ${JSON.stringify(party)}::jsonb), (${pid}, ${party.id}, ${JSON.stringify(party)}::jsonb)`;

  this.duoParties.set(
    party.id,
    party,
  );

  this.partyByPlayer.set(
    inviterId,
    party.id,
  );

  this.partyByPlayer.set(
    pid,
    party.id,
  );

  this.pushDuo(inviterId);
  this.pushDuo(pid);

  return null;
}

duoCancel(pid: string): DuoError | null {
  const invite = [...this.duoInvites.values()].find(invite => invite.fromId === pid);
  if (!invite) return "not_invited";
  this.duoInvites.delete(invite.toId);
  this.pushDuo(pid);
  this.pushDuo(invite.toId);
  return null;
}

duoReject(
  pid: string,
): DuoError | null {
  const invite =
    this.duoInvites.get(pid);

  if (!invite) {
    return "not_invited";
  }

  this.duoInvites.delete(pid);

  this.pushDuo(invite.fromId);
  this.pushDuo(pid);

  return null;
}

async duoLeave(
  pid: string,
): Promise<DuoError | null> {
  const partyId =
    this.partyByPlayer.get(
      pid,
    );

  if (!partyId) {
    return "not_in_party";
  }

  const party =
    this.duoParties.get(
      partyId,
    );

  if (!party) {
    this.partyByPlayer.delete(
      pid,
    );

    return "not_in_party";
  }

  /**
   * Não deixa a party ser dissolvida
   * enquanto um dos membros está:
   *
   * - entrando na fila
   * - na fila
   * - em partida / ready check
   *
   * Primeiro precisa sair da fila.
   */
  if (
    party.memberIds.some(
      (memberId) =>
        this.busyForDuo(
          memberId,
        ),
    )
  ) {
    return "busy";
  }

  await this.db.$executeRaw`DELETE FROM "DuoMembership" WHERE "partyId" = ${partyId}`;
  this.duoParties.delete(
    partyId,
  );

  for (
    const memberId
    of party.memberIds
  ) {
    this.partyByPlayer.delete(
      memberId,
    );
  }

  for (
    const memberId
    of party.memberIds
  ) {
    this.pushDuo(
      memberId,
    );
  }

  return null;
}

duoDisconnect(pid: string) {
  const affected =
    new Set<string>();

  for (
    const [
      targetId,
      invite,
    ] of this.duoInvites
  ) {
    if (
      invite.fromId !== pid &&
      invite.toId !== pid
    ) {
      continue;
    }

    this.duoInvites.delete(
      targetId,
    );

    affected.add(
      invite.fromId,
    );

    affected.add(
      invite.toId,
    );
  }

  const partyId =
    this.partyByPlayer.get(pid);

  if (partyId) {
    const party =
      this.duoParties.get(
        partyId,
      );

    if (party) {
      for (
        const memberId of
        party.memberIds
      ) {
        affected.add(
          memberId,
        );
      }
    } else {
      this.partyByPlayer.delete(
        pid,
      );
    }
  }

  for (
    const playerId of affected
  ) {
    this.pushDuo(playerId);
  }
}

pushDuo(pid: string) {
  this.emit(
    pid,
    "duo",
    this.duoState(pid),
  );
}

  async step(now: number) {
    if (this.stepping) return;
    this.stepping = true;
    try {
      if (this.active.size && now - this.badgeRefreshAt >= 5000) {
        const ids = [...new Set([...this.active.values()].flatMap(match=>match.playerIds))];
        let changed = false;
        for (const player of await this.db.player.findMany({where:{id:{in:ids}}})) {
          const fresh = toPublic(player);
          const previous = this.people.get(player.id);
          if (previous?.selectedTag !== fresh.selectedTag || JSON.stringify(previous?.tags) !== JSON.stringify(fresh.tags)) changed = true;
          this.people.set(player.id,fresh);
        }
        this.badgeRefreshAt = now;
        if (changed) for (const id of ids) this.push(id,now);
      }
      for (const m of [...this.active.values()]) if (!this.dodging.has(m.id)) this.commit(M.tick(m, now), m, now);
      if (this.queue.size >= 12) {
        const season = await currentSeason(this.db);
        let ids: string[] | null;
        this.recentLobbies = this.recentLobbies.slice(-100);
        const repeats = new Map<string, number>();
        for (const lobby of this.recentLobbies) for (let i = 0; i < lobby.ids.length; i++) for (let j = i + 1; j < lobby.ids.length; j++) {
          const key = pairKey(lobby.ids[i], lobby.ids[j]);
          repeats.set(key, (repeats.get(key) ?? 0) + 1);
        }
        while ((ids = findMatch([...this.queue.values()], now, repeats, this.recentLobbies.map(lobby => lobby.ids)))) this.start(ids, season.id, now);
      }
      for (const pid of this.queue.keys()) this.push(pid, now);
    } finally {
      this.stepping = false;
    }
  }

  accept(pid: string, now: number) {
    return this.act(pid, now, (m) => M.accept(m, now, pid, this.mapHistory));
  }
  veto(pid: string, now: number, map: string) {
    return this.act(pid, now, (m) => M.veto(m, now, pid, map));
  }
  code(pid: string, now: number, code: string) {
    return this.act(pid, now, (m) => M.setLobbyCode(m, now, pid, code));
  }
  cancel(pid: string, now: number) {
    return this.act(pid, now, (m) => M.voteCancel(m, now, pid));
  }
  async moderateAbandonment(modId: string, matchId: string, quitter: string, now: number) {
    const mod = await this.db.player.findUnique({ where: { id: modId } });
    if (!mod || !["ADMIN", "OWNER", "MOD"].includes(mod.role)) return "forbidden";
    const m = this.active.get(matchId);
    if (!m || m.status !== "IN_PROGRESS" || !m.playerIds.includes(quitter) || this.dodging.has(matchId)) return "not_allowed";
    this.dodging.add(matchId);
    try {
      await this.chain.get(matchId);
      const name = this.people.get(quitter)?.name ?? quitter;
      const amount = dodgeCost(m, quitter);
      const next: LiveMatch = { ...m, status: "CANCELLED", finishedAt: now, winner: null, dodgedBy: quitter, deltas: { [quitter]: amount }, cancellationReason: `Partida cancelada pela moderação porque ${name} abandonou a partida em andamento.` };
      if (!(await applyQuitPenalty(this.db, matchId, quitter, modId, next))) return "not_allowed";
      this.points.set(quitter, (this.points.get(quitter) ?? 1000) + amount);
      this.commit(next, m, now);
      return null;
    } finally { this.dodging.delete(matchId); }
  }
  async reverify(modId: string, targetId: string, reason: string, now: number) {
    const mod = await this.db.player.findUnique({where:{id:modId},select:{role:true}});
    if (!mod || !["MOD","ADMIN","OWNER"].includes(mod.role)) return "forbidden";
    if (this.busyForDuo(targetId)) return "busy";
    this.joining.add(targetId);
    try {
      const error = await resetVerification(this.db, modId, targetId, reason, now);
      if (!error) {
        this.people.delete(targetId);
        this.emit(targetId,"verification:reset",{});
      }
      return error;
    } finally { this.joining.delete(targetId); }
  }
  async dodge(pid: string, now: number, matchId: string) {
    const m = this.current(pid);
    if (!m || m.id !== matchId || !canDodge(m, pid, now) || this.dodging.has(m.id)) return "not_allowed";
    this.dodging.add(m.id);
    try {
      await this.chain.get(m.id);
      const amount = dodgeCost(m, pid);
      const next: LiveMatch = { ...m, status: "CANCELLED", finishedAt: now, dodgedBy: pid, deltas: { [pid]: amount } };
      const name = this.people.get(pid)?.name ?? pid;
      const party = this.duoParties.get(this.partyByPlayer.get(pid) ?? "");
      const partnerId = party?.memberIds.find(id => id !== pid);
      const result = await recordDodge(this.db, next, pid, name, amount, now, partnerId);
      this.sanctions.set(pid, [...this.recentSanctionTimes(pid, now), now]);
      this.cooldown.set(pid, result.until);
      this.points.set(pid, (this.points.get(pid) ?? m.startingPoints?.[pid] ?? 1000) + amount);
      for (const id of m.playerIds.filter(id => id !== pid)) this.dodgeTickets.set(id, { playerId: id, matchId: m.id, name, confirmed: false, kicked: id === partnerId });
      this.commit(next, m, now);
      for (const id of m.playerIds) this.push(id, now);
      this.emit(pid, "notice", { key: "cooldown" });
      return null;
    } catch { return "failed"; }
    finally { this.dodging.delete(m.id); }
  }
  async confirmDodgeRequeue(pid: string, now: number, matchId: string) {
    const ticket = this.dodgeTickets.get(pid);
    if (!ticket || ticket.matchId !== matchId || this.current(pid) || this.queue.has(pid)) return "not_allowed";
    if (ticket.kicked) {
      await this.db.$executeRaw`DELETE FROM "DodgeRequeue" WHERE "playerId"=${pid} AND "matchId"=${matchId}`;
      this.dodgeTickets.delete(pid);
      this.push(pid, now);
      return "kicked";
    }
    await this.db.$executeRaw`UPDATE "DodgeRequeue" SET "confirmed"=TRUE WHERE "playerId"=${pid} AND "matchId"=${matchId}`;
    ticket.confirmed = true;
    const party = this.duoParties.get(this.partyByPlayer.get(pid) ?? "");
    const ids = party ? [...party.memberIds] : [pid];
    if (party && !ids.every(id => this.dodgeTickets.get(id)?.matchId === matchId && this.dodgeTickets.get(id)?.confirmed)) {
      this.push(pid, now);
      return "waiting_duo";
    }
    const error = await this.join(pid, now);
    if (error) { ticket.confirmed = false; await this.db.$executeRaw`UPDATE "DodgeRequeue" SET "confirmed"=FALSE WHERE "playerId"=${pid} AND "matchId"=${matchId}`; this.push(pid, now); return error; }
    for (const id of ids) {
      const entry = this.queue.get(id);
      if (entry) entry.priorityAt = now;
      this.dodgeTickets.delete(id);
      this.push(id, now);
    }
    await this.db.$executeRaw`DELETE FROM "DodgeRequeue" WHERE "playerId" IN (${Prisma.join(ids)}) AND "matchId"=${matchId}`;
    return null;
  }
  vote(pid: string, now: number, team: Team | "DRAW" | null) {
    return this.act(pid, now, (m) => M.voteResult(m, now, pid, team));
  }
  evidence(pid: string, now: number, key: string) {
    return this.act(pid, now, (m) => M.attachEvidence(m, now, pid, key));
  }
  removeEvidence(pid: string, now: number, key: string) {
    return this.act(pid, now, (m) => M.removeEvidence(m, now, pid, key));
  }

  canUpload(pid: string, now: number) {
    const m = this.current(pid);
    return !!m && m.status === "IN_PROGRESS" && !m.evidence && now >= M.unlockAt(m);
  }

  chat(pid: string, now: number, text: string) {
    const m = this.current(pid) ?? this.recentlyFinished(pid, now);
    const body = text.trim().slice(0, 300);
    if (!m || m.maps.length === 0 || !body || now - (this.chatAt.get(pid) ?? 0) < 1000) return;
    this.chatAt.set(pid, now);
    this.persist(m.id, async () => {
      const row = await this.db.chatMessage.create({ data: { matchId: m.id, playerId: pid, text: body } });
      const line: ChatLine = { id: row.id, playerId: pid, text: body, at: row.createdAt.getTime() };
      for (const p of m.playerIds) this.emit(p, "chat", line);
    });
  }

  /** Partida encerrada há menos de 15 min: o lobby ainda pode mandar o "gg". */
  private recentlyFinished(pid: string, now: number) {
    const m = this.last.get(pid);
    return m && m.finishedAt !== null && now - m.finishedAt < M.POST_CHAT_MS ? m : undefined;
  }

  async history(pid: string): Promise<ChatLine[]> {
    const m = this.current(pid) ?? this.last.get(pid);
    if (!m || m.maps.length === 0) return [];
    const rows = await this.db.chatMessage.findMany({ where: { matchId: m.id }, orderBy: { id: "asc" }, take: 200 });
    return rows.map((r) => ({ id: r.id, playerId: r.playerId, text: r.text, at: r.createdAt.getTime() }));
  }

  push(pid: string, now: number) {
    const m = this.current(pid) ?? this.last.get(pid) ?? null;
    const view = m ? viewFor(m, pid) : null;
    const players: Record<string, PublicPlayer> = {};
    for (const id of view?.playerIds ?? []) {
      const p = this.people.get(id);
      if (p) players[id] = p;
    }
    const q = this.queue.get(pid);
    const party = this.duoParties.get(this.partyByPlayer.get(pid) ?? "");
    const blocked = party?.memberIds.find(id => id !== pid && (this.cooldown.get(id) ?? 0) > now);
    const state: LiveState = {
      now,
      me: { id: pid, points: this.points.get(pid) ?? null, cooldownUntil: this.cooldown.get(pid) ?? 0, nextPenaltyMs: sanctionMs(this.recentSanctionTimes(pid, now).length) },
      dodgeRequeue: !this.current(pid) && !q ? this.dodgeTickets.get(pid) ?? null : null,
      duoCooldown: blocked ? { name: this.people.get(blocked)?.name ?? blocked, until: this.cooldown.get(blocked)! } : null,
      queue: q ? { joinedAt: q.joinedAt, size: this.queue.size } : null,
      match: view,
      players,
    };
    this.emit(pid, "state", state);
  }
private async joinDuo(
  party: DuoParty,
  now: number,
): Promise<JoinError | null> {
  const memberIds = [
    ...party.memberIds,
  ];

  /**
   * Os dois precisam estar completamente
   * livres antes de começarmos.
   */
  if (
    memberIds.some(
      (memberId) =>
        this.queue.has(
          memberId,
        ) ||
        this.joining.has(
          memberId,
        ) ||
        this.seat.has(
          memberId,
        ),
    )
  ) {
    return "busy";
  }

  /**
   * Cooldown local de qualquer um
   * bloqueia o Duo inteiro.
   */
  if (
    memberIds.some(
      (memberId) =>
        (
          this.cooldown.get(
            memberId,
          ) ?? 0
        ) > now,
    )
  ) {
    return "cooldown";
  }

  /**
   * Lock nos dois antes de qualquer await.
   *
   * Isso impede ambos clicarem em
   * "Entrar na fila" simultaneamente
   * e criarem entries duplicadas.
   */
  for (
    const memberId
    of memberIds
  ) {
    this.joining.add(
      memberId,
    );

    this.leftWhileJoining.delete(
      memberId,
    );
  }

  let cancelled =
    false;

  try {
    const players =
      await this.db.player.findMany(
        {
          where: {
            id: {
              in: memberIds,
            },
          },
        },
      );

    if (
      players.length !==
      memberIds.length
    ) {
      return "busy";
    }
    if (players.some(player => !player.isBot && player.verificationStatus && player.verificationStatus !== "APPROVED")) return "verification_required";
    if (players.some(player=>!player.isBot&&!validRoles(player.playRoles?.length?player.playRoles:[player.playRole]))) return "roles_required";
    if (discordRequired()) for (const player of players) {
      if (!player.isBot && (!player.clerkId || !await discordIdFor(player.clerkId))) return "discord_required";
    }

    if (
      players.some(
        (player) =>
          player.bannedUntil &&
          player.bannedUntil.getTime() >
            now,
      )
    ) {
      return "banned";
    }

    if (
      players.some(
        (player) =>
          player.cooldownUntil &&
          player.cooldownUntil.getTime() >
            now,
      )
    ) {
      return "cooldown";
    }

    const season =
      await currentSeason(
        this.db,
      );

    const pointPairs =
      await Promise.all(
        memberIds.map(
          async (
            memberId,
          ) =>
            [
              memberId,
              await pointsOf(
                this.db,
                season.id,
                memberId,
              ),
            ] as const,
        ),
      );

    /**
     * A party pode teoricamente mudar
     * enquanto o banco responde.
     *
     * Então validamos novamente.
     */
    const duoPoints = pointPairs.map(([, points]) => points);
    if (duoPoints.length !== 2 || !duoPoints.every(Number.isFinite) || Math.abs(duoPoints[0] - duoPoints[1]) > 250) return "duo_points_gap";

    const currentParty =
      this.duoParties.get(
        party.id,
      );

    if (
      !currentParty ||
      memberIds.some(
        (memberId) =>
          this.partyByPlayer.get(
            memberId,
          ) !== party.id,
      )
    ) {
      return "busy";
    }

    if (
      memberIds.some(
        (memberId) =>
          this.queue.has(
            memberId,
          ) ||
          this.seat.has(
            memberId,
          ),
      )
    ) {
      return "busy";
    }

    /**
     * Se alguém clicou em sair enquanto
     * estávamos esperando o banco,
     * cancela a entrada dos DOIS.
     */
    for (
      const memberId
      of memberIds
    ) {
      if (
        this.leftWhileJoining.delete(
          memberId,
        )
      ) {
        cancelled =
          true;
      }
    }

    if (!cancelled) {
      const playersById =
        new Map(
          players.map(
            (player) => [
              player.id,
              player,
            ],
          ),
        );

      const pointsById =
        new Map(
          pointPairs,
        );

      for (
        const memberId
        of memberIds
      ) {
        const player =
          playersById.get(
            memberId,
          );

        const points =
          pointsById.get(
            memberId,
          );

        if (
          !player ||
          points ===
            undefined
        ) {
          throw new Error(
            "Falha ao montar QueueEntry do Duo",
          );
        }

        this.people.set(
          memberId,
          toPublic(player),
        );

        this.points.set(
          memberId,
          points,
        );

        this.queue.set(
          memberId,
          {
            playerId:
              memberId,
            playRoles: player.isBot ? PLAYER_ROLES : player.playRoles?.length ? player.playRoles : [player.playRole],

            mm: mmScore({
              tags: player.tags,
              rankScore:
                player.rankScore,

              points,

              matchesPlayed:
                player.matchesPlayed,
            }),

            rankScore:
              player.rankScore,

            /**
             * Os dois recebem o mesmo
             * partyId.
             */
            partyId:
              party.id,

            /**
             * Mesmo início de fila.
             */
            joinedAt:
              now,
          },
        );

        this.last.delete(
          memberId,
        );
      }
    }
  } finally {
    for (
      const memberId
      of memberIds
    ) {
      this.joining.delete(
        memberId,
      );
    }
  }

  /**
   * Atualiza os dois clientes.
   */
  for (
    const memberId
    of memberIds
  ) {
    this.push(
      memberId,
      now,
    );
  }

  return null;
}
  private busyForDuo(
  pid: string,
) {
  return (
    this.queue.has(pid) ||
    this.joining.has(pid) ||
    this.seat.has(pid)
  );
}

private hasPendingDuo(
  pid: string,
) {
  if (
    this.duoInvites.has(pid)
  ) {
    return true;
  }

  for (
    const invite of
    this.duoInvites.values()
  ) {
    if (
      invite.fromId === pid
    ) {
      return true;
    }
  }

  return false;
}

private duoState(
  pid: string,
): DuoState {
  const incoming =
    this.duoInvites.get(pid) ??
    null;

  let outgoing:
    | DuoInvite
    | null = null;

  for (
    const invite of
    this.duoInvites.values()
  ) {
    if (
      invite.fromId === pid
    ) {
      outgoing = invite;
      break;
    }
  }

  const partyId =
    this.partyByPlayer.get(pid);

  const party =
    partyId
      ? (this.duoParties.get(
          partyId,
        ) ?? null)
      : null;

  return {
    incoming,
    outgoing,
    party,
  };
}

  private act(pid: string, now: number, f: (m: LiveMatch) => LiveMatch) {
    const m = this.current(pid);
    return m && !this.dodging.has(m.id) ? this.commit(f(m), m, now) : false;
  }

  private track(m: LiveMatch) {
    this.active.set(m.id, m);
    for (const pid of m.playerIds) this.seat.set(pid, m.id);
  }

  /**
   * Gravações da mesma partida saem em ordem; a memória é a fonte da verdade.
   * Toda gravação é idempotente (estado inteiro, ledger com dedupe), então dá pra repetir em erro de banco.
   */
  private persist(id: string, fn: () => Promise<unknown>) {
    const attempt = async () => {
      for (let i = 0; ; i++) {
        try {
          return await fn();
        } catch (e) {
          if (i >= 4) throw e;
          await new Promise((r) => setTimeout(r, 200 * 2 ** i));
        }
      }
    };
    const p = (this.chain.get(id) ?? Promise.resolve()).then(attempt).catch((e) => console.error("[game] persist", id, e));
    this.chain.set(id, p);
    void p.finally(() => {
      if (this.chain.get(id) === p) this.chain.delete(id);
    });
  }

  private start(ids: string[], seasonId: number, now: number) {
    const entries = ids.map((id) => this.queue.get(id)!);
    for (const id of ids) this.queue.delete(id);
    const m = M.createMatch(
      randomUUID(),
      seasonId,
      now,
      entries.map((e) => ({
  id: e.playerId,
  mm: e.mm,
  points: this.points.get(e.playerId) ?? 1000,
  partyId: e.partyId,
  playRoles: e.playRoles,
})),
      this.lockMs,
    );
    this.entries.set(m.id, entries);
    console.info("[queue] match selection", JSON.stringify({matchId:m.id, prioritySelected:entries.filter(e=>e.priorityAt!==undefined).map(e=>e.playerId), priorityWaiting:[...this.queue.values()].filter(e=>e.priorityAt!==undefined).map(e=>({id:e.playerId,rank:e.rankScore,mm:e.mm,roles:e.playRoles,partyId:e.partyId}))}));
    this.track(m);
    this.persist(m.id, async () => {
      const row = await insertMatch(this.db, m).catch(async (e) => {
        // Retry depois de um insert que gravou mas não respondeu: a linha já existe.
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")) throw e;
        return this.db.match.findUniqueOrThrow({ where: { id: m.id } });
      });
      if (!row) return; // Unit-test persistence mocks do not return a row.
      m.number = row.number;
      const current = this.active.get(m.id) ?? this.last.get(ids[0]);
      if (current?.id === m.id) current.number = row.number;
      for (const id of ids) this.push(id, Date.now());
    });
    for (const id of ids) {
      this.emit(id, "notice", { key: "matchFound" });
      this.push(id, now);
    }
  }

  private commit(next: LiveMatch, prev: LiveMatch, now: number) {
    if (next === prev) return false;
    if (prev.status === "READY_CHECK" && next.status === "MAP_VETO") {
      this.mapHistory.push({id:next.id,playerIds:[...next.playerIds],maps:[...next.maps]});
      this.mapHistory = this.mapHistory.slice(-200);
    }
    if (next.status === "IN_PROGRESS" && prev.status !== "IN_PROGRESS") {
      this.recentLobbies.push({ ids: [...next.playerIds], at: now });
    }
    this.active.set(next.id, next);
    if (isActive(next.status)) this.persist(next.id, () => saveMatch(this.db, next));
    else this.finish(next, now);
    for (const pid of next.playerIds) this.push(pid, now);
    return true;
  }

  private finish(m: LiveMatch, now: number) {
    this.active.delete(m.id);
    for (const pid of m.playerIds) {
      this.seat.delete(pid);
      this.last.set(pid, m);
    }
    if (m.status === "COMPLETED") {
      for (const pid of m.playerIds) {
        const p = this.points.get(pid);
        if (p !== undefined) this.points.set(pid, p + (m.deltas?.[pid] ?? 0));
      }
      this.persist(m.id, () => recordCompletion(this.db, m));
    } else {
      this.persist(m.id, () => saveMatch(this.db, m));
    }
    if (m.status === "CANCELLED" && m.maps.length === 0) this.readyTimeout(m, now);
    this.entries.delete(m.id);
  }

  // ponytail: se o game reiniciar durante o ready check, quem confirmou não volta sozinho pra fila (entries é só memória).
  private readyTimeout(m: LiveMatch, now: number) {
    const missing = m.playerIds.filter((id) => !m.readyIds.includes(id));
    for (const pid of missing) {
      const previous = this.recentSanctionTimes(pid, now);
      const until = now + sanctionMs(previous.length);
      this.sanctions.set(pid, [...previous, now]);
      this.cooldown.set(pid, until);
      this.emit(pid, "notice", { key: "cooldown" });
      this.persist(m.id, () => this.db.$transaction(async tx => {
        await tx.$executeRaw`INSERT INTO "QueueSanction" ("playerId","matchId","until","issuedAt") VALUES (${pid},${m.id},${new Date(until)},${new Date(now)}) ON CONFLICT DO NOTHING`;
        await tx.player.updateMany({ where: { id: pid }, data: { cooldownUntil: new Date(until) } });
      }));
    }
    const entries = this.entries.get(m.id) ?? [];
    const requeued = readyRequeue(entries, m.readyIds, this.offline).filter(entry =>
      !entry.partyId || (this.duoParties.has(entry.partyId) && this.partyByPlayer.get(entry.playerId) === entry.partyId),
    );
    for (const entry of entries) {
      if (entry.partyId && !requeued.some(e => e.playerId === entry.playerId)) {
        this.emit(entry.playerId, "notice", { key: "duoRequeueStopped" });
      }
    }
    for (const e of requeued) {
      this.queue.set(e.playerId, {...e, priorityAt: e.priorityAt ?? now});
      this.last.delete(e.playerId);
      this.emit(e.playerId, "notice", { key: "requeued" });
    }
  }
}
