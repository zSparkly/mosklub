import type {
  Player,
  PrismaClient,
} from "@prisma/client";

import type { RankSlug } from "@/lib/game-data";
import {ownedBadges,displayedBadge} from "@/lib/game/badges";
import { rankRows } from "@/lib/game/ranking";
import type {
  ChatLine,
  LeaderRow,
  LiveMatch,
  PlayerRole,
  PublicPlayer,
  Tag,
  Team,
} from "@/lib/game/types";
import { publicView } from "@/lib/game/view";

import {
  BASE_POINTS,
  pointsOf,
} from "./ledger";
import { fromRow } from "./matches";

export type ModInfo = {
  by: string | null;
  reason: string | null;
  at: number | null;
};

export type HistoryRow = {
  match: LiveMatch;
  team: Team;
  mod: ModInfo;
};

export type VerificationQueueRow = {
  participationAgeBand: string | null;
  id: string;
  mosklubId: string;
  nickname: string | null;
  playRole: string;
  requestedAt: number | null;
};

type ModCols = {
  modById: string | null;
  modReason: string | null;
  modAt: Date | null;
};

type Seated = {
  seats: {
    playerId: string;
    player: Player;
  }[];
};

export const toPublic = (
  p: Player,
): PublicPlayer => ({
  id: p.id,
  mosklubId: p.mosklubId,
  mrId: p.mrId,

  name:
    p.nickname ??
    p.name ??
    "Jogador",
  officialName: p.name,

  nickname: p.nickname,
  rank: p.rank as RankSlug,
  tags: ownedBadges(p.tags),
  selectedTag: displayedBadge(p.tags,p.selectedTag),
  playRole: p.playRole as PlayerRole,
  playRoles: (p.playRoles.length ? p.playRoles : [p.playRole]) as PlayerRole[],
  favoriteHeroes: p.favoriteHeroes,

  inMd10: p.matchesPlayed < 10,
});

const modOf = (
  r: ModCols,
): ModInfo => ({
  by: r.modById,
  reason: r.modReason,
  at: r.modAt?.getTime() ?? null,
});

const peopleOf = (
  rows: Seated[],
) =>
  Object.fromEntries(
    rows.flatMap((r) =>
      r.seats.map((s) => [
        s.playerId,
        toPublic(s.player),
      ]),
    ),
  );

const withSeats = {
  seats: {
    include: {
      player: true,
    },
  },
} as const;

export const currentSeason = (
  db: PrismaClient,
) =>
  db.season.findFirstOrThrow({
    where: {
      endedAt: null,
    },
    orderBy: {
      id: "desc",
    },
  });

// ponytail: agrega em memória;
// vira view materializada se uma season
// passar de ~50k partidas.
export async function leaderboard(
  db: PrismaClient,
  seasonId: number,
): Promise<LeaderRow[]> {
  const [sums, seats] =
    await Promise.all([
      db.pointTx.groupBy({
        by: ["playerId"],
        where: {
          seasonId,
        },
        _sum: {
          amount: true,
        },
      }),

      db.matchPlayer.findMany({
        where: {
          match: {
            seasonId,
            status: "COMPLETED",
          },
        },
        select: {
          playerId: true,
          team: true,
          match: {
            select: {
              winner: true,
            },
          },
        },
      }),
    ]);

  const players =
    await db.player.findMany({
      where: {
        id: {
          in: sums.map(
            (s) => s.playerId,
          ),
        },

        // Jogadores ainda na MD10
        // não aparecem no leaderboard.
        matchesPlayed: {
          gte: 10,
        },
      },
    });

  const sum = new Map(
    sums.map((s) => [
      s.playerId,
      s._sum.amount ?? 0,
    ]),
  );

  const wl = new Map<
    string,
    {
      wins: number;
      losses: number;
    }
  >();

  for (const s of seats) {
    const r =
      wl.get(s.playerId) ?? {
        wins: 0,
        losses: 0,
      };

    if (s.match.winner === s.team) {
      r.wins++;
    } else if (s.match.winner !== null) {
      r.losses++;
    }

    wl.set(s.playerId, r);
  }

  return rankRows(
    players.map((p) => ({
      player: toPublic(p),
      points:
        BASE_POINTS +
        (sum.get(p.id) ?? 0),
      ...(wl.get(p.id) ?? {
        wins: 0,
        losses: 0,
      }),
    })),
  );
}

export async function closedSeasons(
  db: PrismaClient,
) {
  const seasons =
    await db.season.findMany({
      where: {
        endedAt: {
          not: null,
        },
      },
      orderBy: {
        id: "desc",
      },
      include: {
        results: {
          include: {
            player: true,
          },
          orderBy: {
            position: "asc",
          },
        },
      },
    });

  return seasons.map((s) => ({
    id: s.id,
    name: s.name,

    rows: s.results.map(
      (r): LeaderRow => ({
        player: toPublic(
          r.player,
        ),
        points: r.points,
        wins: r.wins,
        losses: r.losses,
        position: r.position,
        rewardEligible:
          r.rewardEligible,
      }),
    ),
  }));
}

/**
 * Partidas que já passaram do ready check.
 * Antes disso os nomes são segredo.
 */
export async function recentMatches(
  db: PrismaClient,
  take: number,
  viewerId: string,
) {
  const rows =
    await db.match.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take,
      include: withSeats,
    });

  const shown = rows.filter(
    (r) =>
      fromRow(r).maps.length > 0,
  );

  return {
    matches: shown.map((r) =>
      publicView(
        fromRow(r),
        viewerId,
      ),
    ),
    players: peopleOf(shown),
  };
}

export async function recentFor(
  db: PrismaClient,
  playerId: string,
  take: number,
) {
  const seats =
    await db.matchPlayer.findMany({
      where: {
        playerId,
      },
      include: {
        match: true,
      },
      orderBy: {
        match: {
          createdAt: "desc",
        },
      },
      take: take * 2,
    });

  return seats
    .map((s) =>
      publicView(
        fromRow(s.match),
        playerId,
      ),
    )
    .filter(
      (m) => m.maps.length > 0,
    )
    .slice(0, take);
}

export async function matchPage(
  db: PrismaClient,
  id: string,
  viewerId: string,
) {
  const row =
    await db.match.findUnique({
      where: {
        id,
      },
      include: {
        ...withSeats,
        chat: {
          orderBy: {
            id: "asc",
          },
          take: 200,
        },
      },
    });

  if (!row) {
    return null;
  }

  const chat: ChatLine[] =
    row.chat.map((c) => ({
      id: c.id,
      playerId: c.playerId,
      text: c.text,
      at: c.createdAt.getTime(),
    }));

  const match = publicView(
    fromRow(row),
    viewerId,
  );

  // Antes do veto nem os nomes
  // nem o chat saem do servidor.
  if (match.maps.length === 0) {
    return {
      match,
      players: {},
      chat: [],
      mod: modOf(row),
    };
  }

  return {
    match,
    players: peopleOf([row]),
    chat,
    mod: modOf(row),
  };
}
export async function homeStats(
  db: PrismaClient,
  id: string,
  seasonId: number,
) {
  const [player, points, seats] =
    await Promise.all([
      db.player.findUniqueOrThrow({
        where: {
          id,
        },
        select: {
          matchesPlayed: true,
        },
      }),

      pointsOf(
        db,
        seasonId,
        id,
      ),

      db.matchPlayer.findMany({
        where: {
          playerId: id,
          match: {
            seasonId,
            status: "COMPLETED",
          },
        },
        select: {
          team: true,
          match: {
            select: {
              winner: true,
            },
          },
        },
      }),
    ]);

  const wins =
    seats.filter(
      (seat) =>
        seat.match.winner ===
        seat.team,
    ).length;

  const losses =
    seats.filter(seat => seat.match.winner !== null && seat.match.winner !== seat.team).length;

  return {
    points,
    wins,
    losses,

    inMd10:
      player.matchesPlayed < 10,

    md10Progress:
      Math.min(
        player.matchesPlayed,
        10,
      ),
  };
}

export async function playerPage(
  db: PrismaClient,
  id: string,
  seasonId: number,
) {
  const p =
    await db.player.findUnique({
      where: {
        id,
      },
    });

  if (!p) {
    return null;
  }

  const [seats, board, points] =
    await Promise.all([
      db.matchPlayer.findMany({
        where: {
          playerId: id,
          match: {
            status: {
              in: [
                "COMPLETED",
                "UNDER_REVIEW",
                "INVALIDATED",
              ],
            },
          },
        },
        include: {
          match: true,
        },
        orderBy: {
          match: {
            createdAt: "desc",
          },
        },
        take: 30,
      }),

      leaderboard(
        db,
        seasonId,
      ),

      pointsOf(
        db,
        seasonId,
        id,
      ),
      ]);

  const modIds = [
    ...new Set(
      seats
        .map(
          (s) =>
            s.match.modById,
        )
        .filter(
          (
            x,
          ): x is string =>
            !!x,
        ),
    ),
  ];

  const mods =
    await db.player.findMany({
      where: {
        id: {
          in: modIds,
        },
      },
      select: {
        id: true,
        name: true,
        nickname: true,
      },
    });
      const completedThisSeason =
    seats.filter(
      (seat) =>
        seat.match.seasonId ===
          seasonId &&
        seat.match.status ===
          "COMPLETED",
    );

  const wins =
    completedThisSeason.filter(
      (seat) =>
        seat.match.winner ===
        seat.team,
    ).length;

  const losses =
    completedThisSeason.filter(seat => seat.match.winner !== null && seat.match.winner !== seat.team).length;

  const boardRow =
    board.find(
      (row) =>
        row.player.id === id,
    ) ?? null;

  const profileRow =
    boardRow ??
    (p.matchesPlayed < 10
      ? {
          player: toPublic(p),
          points,
          wins,
          losses,
          position: 0,
          rewardEligible: false,
        }
      : null);

  return {
    player: toPublic(p),
    bio: p.bio,
    socialLinks: p.socialLinks,
    discordLinked: Boolean(p.discordId),
    media: await db.profileMedia.findUnique({where:{playerId:id}}).then(media => ({
      avatar: media?.avatar ? `/api/profile/${id}/avatar?v=${media.updatedAt.getTime()}` : null,
      banner: media?.banner ? `/api/profile/${id}/banner?v=${media.updatedAt.getTime()}` : null,
    })),

    rankSource:
      p.rankSource,

    modNames:
      Object.fromEntries(
        mods.map((m) => [
          m.id,
          m.name ??
            m.nickname ??
            "Moderador",
        ]),
      ) as Record<
        string,
        string
      >,

    row: profileRow,

    history: seats.map(
      (s): HistoryRow => ({
        match: fromRow(
          s.match,
        ),
        team: s.team as Team,
        mod: modOf(
          s.match,
        ),
      }),
    ),
  };
}

export async function playersList(
  db: PrismaClient,
  seasonId: number,
): Promise<LeaderRow[]> {
  const board =
    await leaderboard(
      db,
      seasonId,
    );

  const rest =
    await db.player.findMany({
      where: {
        isBot: false,
        id: {
          notIn: board.map(
            (r) =>
              r.player.id,
          ),
        },
      },
      orderBy: {
        name: "asc",
      },
    });

  const rows = [
    ...board,
    ...rest.map((p) => ({
      player: toPublic(p),
      points: BASE_POINTS,
      wins: 0,
      losses: 0,
      position: 0,
      rewardEligible: false,
    })),
  ];
  const banners = await db.profileMedia.findMany({
    where: { playerId: { in: rows.map((row) => row.player.id) }, banner: { not: null } },
    select: { playerId: true, updatedAt: true },
  });
  const urls = new Map(banners.map((media) => [media.playerId,
    `/api/profile/${encodeURIComponent(media.playerId)}/banner?v=${media.updatedAt.getTime()}`]));
  return rows.map((row) => ({ ...row, player: { ...row.player, bannerUrl: urls.get(row.player.id) } }));
}


export async function pendingVerifications(
  db: PrismaClient,
): Promise<VerificationQueueRow[]> {
  const rows = await db.player.findMany({
    where: {
      isBot: false,
      verificationStatus: "PENDING",
    },
    orderBy: [
      {
        verificationRequestedAt: "asc",
      },
      {
        createdAt: "asc",
      },
    ],
    select: {
      id: true,
      mosklubId: true,
      nickname: true,
      playRole: true,
      verificationRequestedAt: true,
      participationAgeBand: true,
    },
  });

  return rows.map((player) => ({
    participationAgeBand: player.participationAgeBand,
    id: player.id,
    mosklubId: player.mosklubId,
    nickname: player.nickname,
    playRole: player.playRole,
    requestedAt:
      player.verificationRequestedAt?.getTime() ??
      null,
  }));
}

export async function modQueue(
  db: PrismaClient,
  page = 1,
  status: "ALL" | "COMPLETED" | "CANCELLED" | "INVALIDATED" | "UNDER_REVIEW" = "COMPLETED",
) {
  const counts = await db.match.groupBy({ by: ["status"], _count: { _all: true } });
  const totals = Object.fromEntries(counts.map(r => [r.status, r._count._all]));
  totals.ALL = counts.reduce((sum, r) => sum + r._count._all, 0);
  const totalPages = Math.max(1, Math.ceil((totals[status] ?? 0) / 30));
  const currentPage = Math.min(totalPages, Math.max(1, Number.isSafeInteger(page) ? page : 1));
  const [review, recent] =
    await Promise.all([
      db.match.findMany({
        where: {
          status:
            "UNDER_REVIEW",
        },
        orderBy: [{ finishedAt: "asc" }, { id: "asc" }],
        skip: status === "UNDER_REVIEW" ? (currentPage - 1) * 30 : 0,
        take: 30,
        include: withSeats,
      }),

      db.match.findMany({
        where: {
          ...(status === "ALL" ? {} : { status }),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (currentPage - 1) * 30,
        take: 30,
        include: withSeats,
      }),
    ]);

  const all = [
    ...review,
    ...recent,
  ];

  return {
    pagination: { page: currentPage, totalPages, total: totals[status] ?? 0 },
    totals,
    review:
      review.map(fromRow),

    recent:
      recent.map(fromRow),

    players:
      peopleOf(all),

    mod: Object.fromEntries(
      all.map((r) => [
        r.id,
        modOf(r),
      ]),
    ) as Record<
      string,
      ModInfo
    >,
  };
}
