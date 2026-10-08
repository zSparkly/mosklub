export interface QueueEntry {
  playerId: string;
  mm: number;
  rankScore: number;
  joinedAt: number;

  /**
   * Solo = undefined.
   *
   * Os dois membros de um Duo
   * possuem o mesmo partyId.
   */
  partyId?: string;
}

interface QueueUnit {
  id: string;
  entries: QueueEntry[];
  searchMm: number;
  joinedAt: number;
}

const HIGH_ELO_SCORE = 1200;
const HIGH_ELO_FLOOR = 1000;

/**
 * Faixa de Matchmaking Score.
 *
 * Começa em ±50, abre 50 pontos por minuto
 * e nunca passa de ±400.
 */
export const tolerance = (
  waitMs: number,
) => {
  const minutes = Math.floor(
    Math.max(waitMs, 0) /
      60_000,
  );

  return Math.min(
    50 + minutes * 50,
    400,
  );
};

/**
 * Diferença máxima de rank oficial permitida
 * dentro do mesmo lobby.
 */
export const rankTolerance = (
  waitMs: number,
) => {
  const wait =
    Math.max(waitMs, 0);

  if (wait >= 600_000) {
    return 400;
  }

  if (wait >= 360_000) {
    return 300;
  }

  if (wait >= 180_000) {
    return 200;
  }

  return 100;
};

function rankLobbyAllowed(
  entries: QueueEntry[],
  maxGap: number,
) {
  if (
    entries.length === 0
  ) {
    return false;
  }

  const scores =
    entries.map(
      (entry) =>
        entry.rankScore,
    );

  const min =
    Math.min(...scores);

  const max =
    Math.max(...scores);

  if (
    max - min >
    maxGap
  ) {
    return false;
  }

  /**
   * Celestial / Eternity / OAA
   * nunca podem compartilhar lobby
   * com Platinum ou abaixo.
   *
   * 1000 = Diamond
   * 1200 = Celestial
   */
  if (
    max >= HIGH_ELO_SCORE &&
    min < HIGH_ELO_FLOOR
  ) {
    return false;
  }

  return true;
}

function distanceSort(
  anchor: QueueEntry,
) {
  return (
    a: QueueEntry,
    b: QueueEntry,
  ) =>
    Math.abs(
      a.mm -
        anchor.mm,
    ) -
      Math.abs(
        b.mm -
          anchor.mm,
      ) ||
    a.joinedAt -
      b.joinedAt;
}

function lobbyCost(
  entries: QueueEntry[],
  anchor: QueueEntry,
) {
  return entries.reduce(
    (total, entry) =>
      total +
      Math.abs(
        entry.mm -
          anchor.mm,
      ),
    0,
  );
}

/**
 * Algoritmo original.
 *
 * Mantemos separado para que uma fila
 * composta apenas por solos continue
 * tendo exatamente o mesmo comportamento.
 */
function pickSoloRankCompatibleLobby(
  near: QueueEntry[],
  anchor: QueueEntry,
  maxRankGap: number,
): QueueEntry[] | null {
  const lowerBounds =
    new Set<number>([
      anchor.rankScore -
        maxRankGap,

      ...near
        .map(
          (entry) =>
            entry.rankScore,
        )
        .filter(
          (score) =>
            score <=
            anchor.rankScore,
        ),
    ]);

  let best:
    | QueueEntry[]
    | null = null;

  let bestCost =
    Infinity;

  for (
    const low
    of lowerBounds
  ) {
    const high =
      low +
      maxRankGap;

    if (
      anchor.rankScore <
        low ||
      anchor.rankScore >
        high
    ) {
      continue;
    }

    const inBand =
      near.filter(
        (entry) =>
          entry.rankScore >=
            low &&
          entry.rankScore <=
            high,
      );

    const variants = [
      inBand.filter(
        (entry) =>
          entry.rankScore <
          HIGH_ELO_SCORE,
      ),

      inBand.filter(
        (entry) =>
          entry.rankScore >=
          HIGH_ELO_FLOOR,
      ),
    ];

    for (
      const variant
      of variants
    ) {
      if (
        variant.length <
        12
      ) {
        continue;
      }

      if (
        !variant.some(
          (entry) =>
            entry.playerId ===
            anchor.playerId,
        )
      ) {
        continue;
      }

      const picked = [
        ...variant,
      ]
        .sort(
          distanceSort(
            anchor,
          ),
        )
        .slice(0, 12);

      if (
        !picked.some(
          (entry) =>
            entry.playerId ===
            anchor.playerId,
        )
      ) {
        continue;
      }

      if (
        !rankLobbyAllowed(
          picked,
          maxRankGap,
        )
      ) {
        continue;
      }

      const cost =
        lobbyCost(
          picked,
          anchor,
        );

      if (
        cost < bestCost
      ) {
        best =
          picked;

        bestCost =
          cost;
      }
    }
  }

  return best;
}

function average(
  values: number[],
) {
  return (
    values.reduce(
      (total, value) =>
        total + value,
      0,
    ) /
    values.length
  );
}

/**
 * Converte jogadores em unidades.
 *
 * Solo:
 *   [A]
 *
 * Duo:
 *   [B, C]
 *
 * A busca trabalha com essas unidades,
 * portanto nunca consegue selecionar
 * apenas metade de um Duo.
 */
function buildUnits(
  queue: QueueEntry[],
): QueueUnit[] {
  const grouped =
    new Map<
      string,
      QueueEntry[]
    >();

  for (
    const entry
    of queue
  ) {
    const key =
      entry.partyId
        ? `party:${entry.partyId}`
        : `solo:${entry.playerId}`;

    const current =
      grouped.get(key);

    if (current) {
      current.push(entry);
    } else {
      grouped.set(
        key,
        [entry],
      );
    }
  }

  return [
    ...grouped.entries(),
  ].map(
    ([id, entries]) => ({
      id,

      entries,

      /**
       * É aqui que acontece a regra:
       *
       * Duo 1200 + 1000
       * procura como 1100.
       *
       * Os MMs individuais continuam
       * intactos nas QueueEntries.
       */
      searchMm: average(
        entries.map(
          (entry) =>
            entry.mm,
        ),
      ),

      /**
       * Um Duo só começa efetivamente
       * a esperar quando os dois membros
       * estão disponíveis na fila.
       */
      joinedAt: Math.max(
        ...entries.map(
          (entry) =>
            entry.joinedAt,
        ),
      ),
    }),
  );
}

function flattenUnits(
  units: QueueUnit[],
) {
  return units.flatMap(
    (unit) =>
      unit.entries,
  );
}

function containsUnit(
  units: QueueUnit[],
  target: QueueUnit,
) {
  return units.some(
    (unit) =>
      unit.id ===
      target.id,
  );
}

interface UnitSelection {
  units: QueueUnit[];
  cost: number;
  joinedCost: number;
}

/**
 * Escolhe unidades totalizando exatamente
 * 12 jogadores.
 *
 * É um pequeno knapsack de no máximo
 * 12 slots, então continua extremamente
 * barato mesmo com bastante gente na fila.
 */
function pickExactTwelve(
  candidates: QueueUnit[],
  anchor: QueueUnit,
): QueueUnit[] | null {
  if (
    !containsUnit(
      candidates,
      anchor,
    )
  ) {
    return null;
  }

  const anchorSize =
    anchor.entries.length;

  if (
    anchorSize > 12
  ) {
    return null;
  }

  const dp =
    new Map<
      number,
      UnitSelection
    >();

  dp.set(
    anchorSize,
    {
      units: [anchor],
      cost: 0,
      joinedCost:
        anchor.joinedAt,
    },
  );

  const others =
    candidates
      .filter(
        (unit) =>
          unit.id !==
          anchor.id,
      )
      .sort(
        (a, b) =>
          Math.abs(
            a.searchMm -
              anchor.searchMm,
          ) -
            Math.abs(
              b.searchMm -
                anchor.searchMm,
            ) ||
          a.joinedAt -
            b.joinedAt,
      );

  for (
    const unit
    of others
  ) {
    const size =
      unit.entries.length;

    const distanceCost =
      Math.abs(
        unit.searchMm -
          anchor.searchMm,
      ) * size;

    const previous = [
      ...dp.entries(),
    ].sort(
      ([a], [b]) =>
        b - a,
    );

    for (
      const [
        used,
        selection,
      ]
      of previous
    ) {
      const next =
        used + size;

      if (next > 12) {
        continue;
      }

      const candidate:
        UnitSelection = {
        units: [
          ...selection.units,
          unit,
        ],

        cost:
          selection.cost +
          distanceCost,

        joinedCost:
          selection.joinedCost +
          unit.joinedAt,
      };

      const existing =
        dp.get(next);

      if (
        !existing ||
        candidate.cost <
          existing.cost ||
        (
          candidate.cost ===
            existing.cost &&
          candidate.joinedCost <
            existing.joinedCost
        )
      ) {
        dp.set(
          next,
          candidate,
        );
      }
    }
  }

  return (
    dp.get(12)?.units ??
    null
  );
}

function unitLobbyCost(
  units: QueueUnit[],
  anchor: QueueUnit,
) {
  return units.reduce(
    (total, unit) =>
      total +
      Math.abs(
        unit.searchMm -
          anchor.searchMm,
      ) *
        unit.entries.length,
    0,
  );
}

function pickPartyRankCompatibleLobby(
  nearUnits: QueueUnit[],
  anchor: QueueUnit,
  maxRankGap: number,
): QueueEntry[] | null {
  const nearEntries =
    flattenUnits(
      nearUnits,
    );

  const anchorScores =
    anchor.entries.map(
      (entry) =>
        entry.rankScore,
    );

  const anchorMin =
    Math.min(
      ...anchorScores,
    );

  const anchorMax =
    Math.max(
      ...anchorScores,
    );

  /**
   * Testamos possíveis janelas de rank
   * e só aceitamos uma janela se TODOS
   * os membros da unidade couberem nela.
   */
  const lowerBounds =
    new Set<number>([
      anchorMin,
      anchorMax -
        maxRankGap,

      ...nearEntries.map(
        (entry) =>
          entry.rankScore,
      ),

      ...nearEntries.map(
        (entry) =>
          entry.rankScore -
          maxRankGap,
      ),
    ]);

  let best:
    | QueueEntry[]
    | null = null;

  let bestCost =
    Infinity;

  for (
    const low
    of lowerBounds
  ) {
    const high =
      low +
      maxRankGap;

    const anchorFits =
      anchor.entries.every(
        (entry) =>
          entry.rankScore >=
            low &&
          entry.rankScore <=
            high,
      );

    if (!anchorFits) {
      continue;
    }

    const inBand =
      nearUnits.filter(
        (unit) =>
          unit.entries.every(
            (entry) =>
              entry.rankScore >=
                low &&
              entry.rankScore <=
                high,
          ),
      );

    const variants = [
      /**
       * Lobby normal:
       * ninguém Celestial+.
       */
      inBand.filter(
        (unit) =>
          unit.entries.every(
            (entry) =>
              entry.rankScore <
              HIGH_ELO_SCORE,
          ),
      ),

      /**
       * Lobby high elo:
       * todos Diamond+.
       */
      inBand.filter(
        (unit) =>
          unit.entries.every(
            (entry) =>
              entry.rankScore >=
              HIGH_ELO_FLOOR,
          ),
      ),
    ];

    for (
      const variant
      of variants
    ) {
      const playerCount =
        variant.reduce(
          (total, unit) =>
            total +
            unit.entries.length,
          0,
        );

      if (
        playerCount < 12
      ) {
        continue;
      }

      const pickedUnits =
        pickExactTwelve(
          variant,
          anchor,
        );

      if (!pickedUnits) {
        continue;
      }

      const picked =
        flattenUnits(
          pickedUnits,
        );

      if (
        picked.length !== 12
      ) {
        continue;
      }

      if (
        !rankLobbyAllowed(
          picked,
          maxRankGap,
        )
      ) {
        continue;
      }

      const cost =
        unitLobbyCost(
          pickedUnits,
          anchor,
        );

      if (
        cost < bestCost
      ) {
        best =
          picked;

        bestCost =
          cost;
      }
    }
  }

  return best;
}

/**
 * Procura os 12 jogadores.
 *
 * Sem Duo:
 * mantém o algoritmo original.
 *
 * Com Duo:
 * cada party vira uma unidade indivisível
 * e procura pela média do MM dos membros.
 */
export function findMatch(
  queue: QueueEntry[],
  now: number,
): string[] | null {
  if (
    queue.length < 12
  ) {
    return null;
  }

  const hasParties =
    queue.some(
      (entry) =>
        Boolean(
          entry.partyId,
        ),
    );

  /**
   * Mantém comportamento antigo
   * exatamente igual para fila solo.
   */
  if (!hasParties) {
    const anchors = [
      ...queue,
    ].sort(
      (a, b) =>
        a.joinedAt -
        b.joinedAt,
    );

    for (
      const anchor
      of anchors
    ) {
      const wait =
        now -
        anchor.joinedAt;

      const mmTolerance =
        tolerance(wait);

      const maxRankGap =
        rankTolerance(
          wait,
        );

      const near =
        queue.filter(
          (entry) =>
            Math.abs(
              entry.mm -
                anchor.mm,
            ) <=
            mmTolerance,
        );

      if (
        near.length < 12
      ) {
        continue;
      }

      const lobby =
        pickSoloRankCompatibleLobby(
          near,
          anchor,
          maxRankGap,
        );

      if (lobby) {
        return lobby.map(
          (entry) =>
            entry.playerId,
        );
      }
    }

    return null;
  }

  const units =
    buildUnits(queue);

  const anchors = [
    ...units,
  ].sort(
    (a, b) =>
      a.joinedAt -
      b.joinedAt,
  );

  for (
    const anchor
    of anchors
  ) {
    const wait =
      now -
      anchor.joinedAt;

    const mmTolerance =
      tolerance(wait);

    const maxRankGap =
      rankTolerance(wait);

    const nearUnits =
      units.filter(
        (unit) =>
          Math.abs(
            unit.searchMm -
              anchor.searchMm,
          ) <=
          mmTolerance,
      );

    const nearCount =
      nearUnits.reduce(
        (total, unit) =>
          total +
          unit.entries.length,
        0,
      );

    if (
      nearCount < 12
    ) {
      continue;
    }

    const lobby =
      pickPartyRankCompatibleLobby(
        nearUnits,
        anchor,
        maxRankGap,
      );

    if (lobby) {
      return lobby.map(
        (entry) =>
          entry.playerId,
      );
    }
  }

  return null;
}