/** Peso do Rank Score:
 * 0.8 com 0 partidas,
 * cai 0.04 por partida,
 * trava em 0.4 a partir de 10.
 */
export const rankWeight = (
  matchesPlayed: number,
) =>
  0.8 -
  0.04 *
    Math.min(
      Math.max(
        matchesPlayed,
        0,
      ),
      10,
    );

// Matchmaking-only adjustment; does not grant leaderboard points.
export const PRO_MM_BONUS = 120;

export function mmScore(p: {
  rankScore: number;
  points: number;
  matchesPlayed: number;
  tags?: readonly string[];
}): number {
  const w = rankWeight(
    p.matchesPlayed,
  );

  return (
    w * p.rankScore +
    (1 - w) * p.points +
    (p.tags?.includes("PRO") ? PRO_MM_BONUS : 0)
  );
}

import { assignRoles, compositionPenalty } from "./role-assignment";

export interface Split {
  A: string[];
  B: string[];
  strengthA: number;
  strengthB: number;
  assignedRoles?: Record<string, string>;
}

export interface SplitPlayer {
  id: string;
  mm: number;
  playRoles?: string[];

  /**
   * Mesmo partyId nos dois
   * membros de um Duo.
   *
   * Solo = undefined.
   */
  partyId?: string;
}

const avg = (
  xs: number[],
) =>
  xs.reduce(
    (sum, value) =>
      sum + value,
    0,
  ) / xs.length;

function keepsPartiesTogether(
  A: SplitPlayer[],
  B: SplitPlayer[],
) {
  const side =
    new Map<
      string,
      "A" | "B"
    >();

  for (const player of A) {
    if (!player.partyId) {
      continue;
    }

    const existing =
      side.get(
        player.partyId,
      );

    if (
      existing &&
      existing !== "A"
    ) {
      return false;
    }

    side.set(
      player.partyId,
      "A",
    );
  }

  for (const player of B) {
    if (!player.partyId) {
      continue;
    }

    const existing =
      side.get(
        player.partyId,
      );

    if (
      existing &&
      existing !== "B"
    ) {
      return false;
    }

    side.set(
      player.partyId,
      "B",
    );
  }

  return true;
}

function duoCount(
  players: SplitPlayer[],
) {
  const ids =
    new Set<string>();

  for (const player of players) {
    if (player.partyId) {
      ids.add(
        player.partyId,
      );
    }
  }

  return ids.size;
}

/**
 * Penalidade pequena para evitar,
 * quando o balanceamento é parecido,
 * colocar todos os Duos no mesmo lado.
 *
 * Isso é preferência suave:
 * o MM continua sendo muito mais
 * importante que a distribuição
 * dos Duos.
 */
const DUO_DISTRIBUTION_WEIGHT =
  3;

/**
 * Testa todas as divisões 6x6
 * com o jogador 0 fixo no A.
 *
 * Regras:
 * - Duo nunca é separado;
 * - força usa MM individual;
 * - diferença de média é o fator principal;
 * - extremos continuam entrando no custo;
 * - em soluções parecidas, prefere distribuir
 *   Duos entre A e B.
 */
export function splitTeams(
  players: SplitPlayer[],
): Split {
  if (players.length !== 12) {
    throw new Error(
      "splitTeams precisa de 12 jogadores",
    );
  }

  const rest =
    players.slice(1);

  let best: Split = {
    A: [],
    B: [],
    strengthA: 0,
    strengthB: 0,
  };

  let bestCost =
    Infinity;

  const pick = (
    start: number,
    chosen: number[],
  ) => {
    if (
      chosen.length === 5
    ) {
      const inA =
        new Set(chosen);

      const A = [
        players[0],
        ...chosen.map(
          (index) =>
            rest[index],
        ),
      ];

      const B =
        rest.filter(
          (_, index) =>
            !inA.has(
              index,
            ),
        );

      if (
        !keepsPartiesTogether(
          A,
          B,
        )
      ) {
        return;
      }

      const rolesA = assignRoles(A);
      const rolesB = assignRoles(B);
      if (!rolesA || !rolesB) return;
      const a =
        A.map(
          (player) =>
            player.mm,
        );

      const b =
        B.map(
          (player) =>
            player.mm,
        );

      const strengthA =
        avg(a);

      const strengthB =
        avg(b);

      const balanceCost =
        Math.abs(
          strengthA -
            strengthB,
        );

      const extremesCost =
        0.1 *
        (
          Math.abs(
            Math.max(...a) -
              Math.max(...b),
          ) +
          Math.abs(
            Math.min(...a) -
              Math.min(...b),
          )
        );

      const duoDifference =
        Math.abs(
          duoCount(A) -
            duoCount(B),
        );

      const duoCost =
        duoDifference *
        DUO_DISTRIBUTION_WEIGHT;

      const cost =
        balanceCost +
        extremesCost +
        duoCost + 30 * (compositionPenalty(rolesA) + compositionPenalty(rolesB));

      if (
        cost <
        bestCost
      ) {
        bestCost =
          cost;

        best = {
          A: A.map(
            (player) =>
              player.id,
          ),

          B: B.map(
            (player) =>
              player.id,
          ),

          strengthA,

          strengthB,
          assignedRoles: { ...rolesA, ...rolesB },
        };
      }

      return;
    }

    for (
      let index = start;
      index <
      rest.length;
      index++
    ) {
      pick(
        index + 1,
        [
          ...chosen,
          index,
        ],
      );
    }
  };

  pick(0, []);

  if (
    best.A.length !== 6 ||
    best.B.length !== 6
  ) {
    throw new Error(
      "Não foi possível dividir os jogadores respeitando as parties",
    );
  }

  return best;
}
