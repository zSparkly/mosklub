import { splitTeams } from "./matchmaking";
import { assignRoles } from "./role-assignment";

export interface QueueEntry {
  playerId: string;
  mm: number;
  rankScore: number;
  joinedAt: number;
  priorityAt?: number;
  playRoles?: string[];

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

const priorityCount = (units: QueueUnit[]) => units.reduce((count, unit) => count + unit.entries.filter(e => e.priorityAt !== undefined).length, 0);
const unitPriority = (unit: QueueUnit) => Math.min(...unit.entries.map(e => e.priorityAt ?? Infinity));
const priorityOrder = (a: QueueUnit, b: QueueUnit) => {
  const ap = unitPriority(a), bp = unitPriority(b);
  return ap === bp ? a.joinedAt - b.joinedAt : ap < bp ? -1 : 1;
};

/** Soft preference only: rank/MM eligibility and the oldest anchor stay unchanged. */
export type RepeatHistory = ReadonlyMap<string, number>;
export const pairKey = (a: string, b: string) => JSON.stringify([a, b].sort());
function repetitionCost(a: QueueEntry[], b: QueueEntry[], history?: RepeatHistory) {
  if (!history) return 0;
  let cost = 0;
  for (const left of a) for (const right of b) {
    if (left.playerId === right.playerId || (left.partyId && left.partyId === right.partyId)) continue;
    cost += Math.min(history.get(pairKey(left.playerId, right.playerId)) ?? 0, 3) * 20;
  }
  return cost;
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
  ].filter(([id, entries]) => !id.startsWith("party:") || entries.length === 2).map(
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
  priority: number;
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
  repeats?: RepeatHistory,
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
      priority: priorityCount([anchor]),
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
        priority: selection.priority + priorityCount([unit]),
        units: [
          ...selection.units,
          unit,
        ],

        cost:
          selection.cost +
          distanceCost + repetitionCost(flattenUnits(selection.units), unit.entries, repeats),

        joinedCost:
          selection.joinedCost +
          unit.joinedAt,
      };

      const existing =
        dp.get(next);

      if (
        !existing ||
        candidate.priority > existing.priority || (candidate.priority === existing.priority && (candidate.cost <
          existing.cost ||
        (
          candidate.cost ===
            existing.cost &&
          candidate.joinedCost <
            existing.joinedCost
        )))
      ) {
        dp.set(
          next,
          candidate,
        );
      }
    }
  }

  const picked = dp.get(12)?.units;
  if (!picked) return null;
  return repeats?.size ? rotateLobby(picked, candidates, anchor, repeats) : picked;
}

/** Bounded swaps consider the next lobby too, rather than leaving all familiar
 * players together in the remaining queue. Every swap preserves party size,
 * the oldest anchor, and the already validated rank/MM candidate window. */
function rotateLobby(picked: QueueUnit[], candidates: QueueUnit[], anchor: QueueUnit, history: RepeatHistory) {
  const pool = [...picked, ...candidates.filter(unit => !picked.includes(unit)).slice(0, 36)];
  const pairs = pool.map(a => pool.map(b => repetitionCost(a.entries, b.entries, history)));
  const distance = pool.map(unit => Math.abs(unit.searchMm - anchor.searchMm) * unit.entries.length);
  let selected = new Set(picked.map(unit => pool.indexOf(unit)));
  const score = (chosen: Set<number>) => {
    let cost = 0;
    for (let i = 0; i < pool.length; i++) {
      if (chosen.has(i)) cost += distance[i];
      for (let j = i + 1; j < pool.length; j++) {
        if (chosen.has(i) === chosen.has(j)) cost += pairs[i][j];
      }
    }
    return cost;
  };
  let best = score(selected);
  const selectedPriority = (chosen: Set<number>) => priorityCount([...chosen].map(i => pool[i]));
  let bestPriority = selectedPriority(selected);
  for (let pass = 0; pass < 6; pass++) {
    let improved: Set<number> | null = null;
    for (const outgoing of selected) {
      if (pool[outgoing].id === anchor.id) continue;
      for (let incoming = 0; incoming < pool.length; incoming++) {
        if (selected.has(incoming) || pool[incoming].entries.length !== pool[outgoing].entries.length) continue;
        const next = new Set(selected); next.delete(outgoing); next.add(incoming);
        const cost = score(next);
        const priority = selectedPriority(next);
        if (priority > bestPriority || (priority === bestPriority && cost < best)) { best = cost; bestPriority = priority; improved = next; }
      }
    }
    if (!improved) break;
    selected = improved;
  }
  return [...selected].map(i => pool[i]);
}

function unitLobbyCost(
  units: QueueUnit[],
  anchor: QueueUnit,
  repeats?: RepeatHistory,
) {
  const entries = flattenUnits(units);
  return repetitionCost(entries, entries, repeats) / 2 + units.reduce(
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
  repeats?: RepeatHistory,
  blockedGroups: ReadonlySet<string>[] = [],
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

  let bestPriority = -1;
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

      let pickedUnits =
        pickExactTwelve(
          variant,
          anchor,
          repeats,
        );

      if (!pickedUnits) {
        continue;
      }

      // Prefer the ranked/rotated proposal, but replace incompatible roles
      // using whole party units from the same validated rank window.
      const valid = (units: QueueUnit[]) => {
        const entries = flattenUnits(units);
        if (blockedGroups.some(group => entries.every(e => group.has(e.playerId)))) return false;
        if (!assignRoles(entries.map(e => ({ id: e.playerId, playRoles: e.playRoles })), 6)) return false;
        try { splitTeams(entries.map(e => ({ id: e.playerId, mm: e.mm, partyId: e.partyId, playRoles: e.playRoles }))); return true; }
        catch { return false; }
      };
      if (!valid(pickedUnits)) {
        if (playerCount === 12) continue;
        const pool = [...pickedUnits, ...variant.filter(u => !pickedUnits!.includes(u))].sort(priorityOrder);
        let attempts = 0;
        let replacement: QueueUnit[] | null = null;
        const search = (index: number, chosen: QueueUnit[], count: number) => {
          if (replacement || ++attempts > 2000 || count > 12) return;
          const entries = flattenUnits(chosen);
          if (!assignRoles(entries.map(e => ({ id: e.playerId, playRoles: e.playRoles })), 6)) return;
          if (count === 12) { if (valid(chosen)) replacement = chosen; return; }
          for (let i = index; i < pool.length; i++) {
            if (pool[i].id === anchor.id) continue;
            search(i + 1, [...chosen, pool[i]], count + pool[i].entries.length);
            if (replacement) return;
          }
        };
        search(0, [anchor], anchor.entries.length);
        if (!replacement) continue;
        pickedUnits = replacement;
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
          repeats,
        );

      if (
        priorityCount(pickedUnits) > bestPriority || (priorityCount(pickedUnits) === bestPriority && cost < bestCost)
      ) {
        bestPriority = priorityCount(pickedUnits);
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
  history?: RepeatHistory,
  recentLobbies: readonly (readonly string[])[] = [],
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
  const repeats = history;
  // Only block a cohort when that was every member's most recent match.
  // No timer can release it: a different, eligible combination is required.
  const lastLobby = new Map<string, number>();
  recentLobbies.forEach((ids, index) => ids.forEach(id => lastLobby.set(id, index)));
  const blockedGroups = recentLobbies.flatMap((ids, index) =>
    ids.length === 12 && ids.every(id => lastLobby.get(id) === index) ? [new Set(ids)] : []);
  if (!hasParties && !repeats?.size && !blockedGroups.length && !queue.some(e => e.playRoles?.length || e.priorityAt !== undefined)) {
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
  ].sort(priorityOrder);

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
        repeats,
        blockedGroups,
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
