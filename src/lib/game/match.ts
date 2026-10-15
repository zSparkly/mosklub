import { MAPS } from "@/lib/game-data";
import { matchDelta, individualDelta, teamDifficultyDelta } from "./elo";
import { splitTeams } from "./matchmaking";
import { rand, shuffled } from "./rng";
import { mapSlate, type MapExposure } from "./map-rotation";
import type {
  LiveMatch,
  MatchResult,
  Team,
} from "./types";

export const READY_MS = 60_000;
export const VETO_MS = 30_000;
export const VETO_VOTES = 4;
export const LOBBY_MS = 600_000;
export const LOCK_MS = 360_000;
export const RESULT_MS =
  5_400_000;
export const COOLDOWN_MS =
  300_000;
export const POST_CHAT_MS =
  900_000;

const CANCEL_VOTES = 8;
const RESULT_VOTES = 7;

const LOBBY_CODE =
  /^[\p{L}\p{N}][\p{L}\p{N} ._#-]{2,59}$/u;

const other = (
  team: Team,
): Team =>
  team === "A"
    ? "B"
    : "A";

const remaining = (
  match: LiveMatch,
) =>
  match.maps.filter(
    (map) =>
      !match.vetoes.some(
        (veto) =>
          veto.map === map,
      ),
  );

const count = (
  match: LiveMatch,
  team: MatchResult,
) =>
  Object.values(
    match.resultVotes,
  ).filter(
    (vote) =>
      vote === team,
  ).length;

export const teamOf = (
  match: LiveMatch,
  pid: string,
): Team | null =>
  match.teams.A.includes(pid)
    ? "A"
    : match.teams.B.includes(
          pid,
        )
      ? "B"
      : null;

export const unlockAt = (
  match: LiveMatch,
) =>
  (
    match.startedAt ??
    Infinity
  ) + match.lockMs;

export function createMatch(
  id: string,
  seasonId: number,
  now: number,
  players: {
    id: string;
    mm: number;
    points?: number;
    partyId?: string;
    playRoles?: string[];
  }[],
  lockMs = LOCK_MS,
): LiveMatch {
  /**
   * splitTeams agora conhece partyId.
   *
   * Isso garante que os dois membros
   * do mesmo Duo permaneçam no mesmo
   * time.
   *
   * O cálculo de strength continua
   * usando o MM individual.
   */
  const split =
    splitTeams(players);

  return {
    id,
    seasonId,
    status:
      "READY_CHECK",
    createdAt: now,
    scoringVersion: "TEAM_DIFFICULTY_V1",
    lockMs,

    playerIds:
      players.map(
        (player) =>
          player.id,
      ),

    teams: {
      A: split.A,
      B: split.B,
    },
    assignedRoles: split.assignedRoles,
    ...(players.every(p => Number.isFinite(p.points)) ? {startingPoints: Object.fromEntries(players.map(p => [p.id, p.points!]))} : {}),

    strength: {
      A: split.strengthA,
      B: split.strengthB,
    },

    readyIds: [],

    readyDeadline:
      now + READY_MS,

    maps: [],

    vetoes: [],
    vetoVotes: {},

    vetoTurn: "A",

    vetoDeadline: null,

    selectedMap: null,

    hostId: null,

    lobbyCode: null,

    lobbyDeadline: null,

    startedAt: null,

    cancelYes: [],

    resultVotes: {},

    evidence: null,

    winner: null,

    deltas: null,

    reviewReason: null,

    finishedAt: null,
  };
}

export function accept(
  match: LiveMatch,
  now: number,
  pid: string,
  history: readonly MapExposure[] = [],
): LiveMatch {
  if (
    match.status !==
      "READY_CHECK" ||
    now >
      match.readyDeadline ||
    !match.playerIds.includes(
      pid,
    ) ||
    match.readyIds.includes(
      pid,
    )
  ) {
    return match;
  }

  const readyIds = [
    ...match.readyIds,
    pid,
  ];

  if (
    readyIds.length < 12
  ) {
    return {
      ...match,
      readyIds,
    };
  }

  const maps = mapSlate(MAPS.map(map => map.slug), match.playerIds, history, match.id);

  return {
    ...match,

    readyIds,

    status:
      "MAP_VETO",
    dodgeDeadline: now + 4 * 60_000,

    maps,

    vetoTurn: "A",

    vetoDeadline:
      now + VETO_MS,
  };
}

function passVeto(
  match: LiveMatch,
  now: number,
  map: string,
  by: string | null,
): LiveMatch {
  const vetoes = [
    ...match.vetoes,
    {
      map,
      team:
        match.vetoTurn,
      by,
    },
  ];

  if (
    vetoes.length < 2
  ) {
    return {
      ...match,

      vetoes,

      vetoVotes: {},
      vetoTurn: other(
        match.vetoTurn,
      ),

      vetoDeadline:
        now + VETO_MS,
    };
  }

  const done = {
    ...match,
    vetoes,
  };

  return {
    ...done,

    status:
      "LOBBY_CREATING",

    vetoDeadline: null,
    vetoVotes: {},

    selectedMap:
      remaining(done)[0],

    hostId:
      match.playerIds[
        Math.floor(
          rand(
            match.id,
            "host",
          ) *
            match.playerIds
              .length,
        )
      ],

    lobbyDeadline:
      now + LOBBY_MS,
  };
}

export function veto(
  match: LiveMatch,
  now: number,
  pid: string,
  map: string,
): LiveMatch {
  if (
    match.status !==
      "MAP_VETO" ||
    teamOf(
      match,
      pid,
    ) !==
      match.vetoTurn ||
    now >= (match.vetoDeadline ?? Infinity) ||
    !remaining(
      match,
    ).includes(map)
  ) {
    return match;
  }

  const vetoVotes = { ...match.vetoVotes, [pid]: map };
  const updated = { ...match, vetoVotes };
  const count = match.teams[match.vetoTurn].filter((id) => vetoVotes[id] === map).length;
  return count >= VETO_VOTES ? passVeto(updated, now, map, pid) : updated;
}

export function setLobbyCode(
  match: LiveMatch,
  now: number,
  pid: string,
  code: string,
): LiveMatch {
  const normalized =
    code.trim();

  if (
    match.status !==
      "LOBBY_CREATING" ||
    pid !==
      match.hostId ||
    !LOBBY_CODE.test(
      normalized,
    )
  ) {
    return match;
  }

  return {
    ...match,

    status:
      "IN_PROGRESS",

    lobbyCode:
      normalized,

    lobbyDeadline: null,

    startedAt: now,
  };
}

export function voteCancel(
  match: LiveMatch,
  now: number,
  pid: string,
): LiveMatch {
  if (
    (
      match.status !==
        "LOBBY_CREATING" &&
      match.status !==
        "IN_PROGRESS"
    ) ||
    !match.playerIds.includes(
      pid,
    ) ||
    match.cancelYes.includes(
      pid,
    )
  ) {
    return match;
  }

  const cancelYes = [
    ...match.cancelYes,
    pid,
  ];

  if (
    cancelYes.length >=
    CANCEL_VOTES
  ) {
    return {
      ...match,
      cancelYes,
      status:
        "CANCELLED",
      finishedAt: now,
    };
  }

  return {
    ...match,
    cancelYes,
  };
}

export function complete(
  match: LiveMatch,
  winner: Team,
  now: number,
): LiveMatch {
  const loser =
    other(winner);

  const delta =
    (match.scoringVersion === "TEAM_DIFFICULTY_V1" ? teamDifficultyDelta : matchDelta)(
      match.strength[
        winner
      ],
      match.strength[
        loser
      ],
    );

  const deltas: Record<
    string,
    number
  > = {};
  const points = match.startingPoints;
  const average = match.scoringVersion !== "TEAM_DIFFICULTY_V1" && points && match.playerIds.every(id => Number.isFinite(points[id]))
    ? match.playerIds.reduce((sum, id) => sum + points[id], 0) / match.playerIds.length
    : null;

  for (
    const pid
    of match.teams[
      winner
    ]
  ) {
    deltas[pid] =
      average !== null ? individualDelta(points![pid], average, true) : delta.win;
  }

  for (
    const pid
    of match.teams[
      loser
    ]
  ) {
    deltas[pid] =
      average !== null ? individualDelta(points![pid], average, false) : delta.loss;
  }

  return {
    ...match,

    status:
      "COMPLETED",

    winner,

    deltas,

    finishedAt: now,
  };
}

function settle(
  match: LiveMatch,
  now: number,
): LiveMatch {
  const votesDraw = count(match, "DRAW");
  if (votesDraw >= RESULT_VOTES && match.evidence) {
    return { ...match, status: "COMPLETED", draw: true, winner: null,
      deltas: Object.fromEntries(match.playerIds.map(id => [id, 0])), finishedAt: now };
  }
  const votesA =
    count(
      match,
      "A",
    );

  const votesB =
    count(
      match,
      "B",
    );

  const winner: Team | null =
    votesA >=
    RESULT_VOTES
      ? "A"
      : votesB >=
          RESULT_VOTES
        ? "B"
        : null;

  if (
    winner &&
    match.evidence
  ) {
    return complete(
      match,
      winner,
      now,
    );
  }

  if (
    !winner && votesDraw < RESULT_VOTES &&
    Math.max(
      votesA,
      votesB,
      votesDraw,
    ) +
      (
        12 -
        votesA -
        votesB - votesDraw
      ) <
      RESULT_VOTES
  ) {
    return {
      ...match,

      status:
        "UNDER_REVIEW",

      reviewReason:
        "split",

      finishedAt: now,
    };
  }

  return match;
}

const canReport = (
  match: LiveMatch,
  now: number,
  pid: string,
) =>
  match.status ===
    "IN_PROGRESS" &&
  now >=
    unlockAt(match) &&
  match.playerIds.includes(
    pid,
  );

export function voteResult(
  match: LiveMatch,
  now: number,
  pid: string,
  team: MatchResult | null,
): LiveMatch {
  if (
    !canReport(
      match,
      now,
      pid,
    ) ||
    (
      team !== "A" &&
      team !== "B" &&
      team !== "DRAW" &&
      team !== null
    )
  ) {
    return match;
  }

  const resultVotes = { ...match.resultVotes };
  if (team === null || resultVotes[pid] === team) delete resultVotes[pid];
  else resultVotes[pid] = team;
  return settle(
    {
      ...match,

      resultVotes,
    },

    now,
  );
}

export function attachEvidence(
  match: LiveMatch,
  now: number,
  pid: string,
  key: string,
): LiveMatch {
  if (
    !canReport(
      match,
      now,
      pid,
    ) ||
    !key ||
    match.evidence
  ) {
    return match;
  }

  return settle(
    {
      ...match,
      evidence: key,
      evidenceBy: pid,
      evidenceAt: now,
    },

    now,
  );
}

/** Only the uploader may withdraw the current screenshot before settlement. */
export function removeEvidence(match: LiveMatch, now: number, pid: string, key: string): LiveMatch {
  if (!canReport(match, now, pid) || match.evidenceBy !== pid || !key || match.evidence !== key) return match;
  const { evidenceBy: _by, evidenceAt: _at, ...rest } = match;
  return { ...rest, evidence: null };
}

/**
 * Prazos absolutos:
 * mesmo (match, now) dá o mesmo resultado,
 * inclusive depois de reiniciar o servidor.
 */
export function tick(
  match: LiveMatch,
  now: number,
): LiveMatch {
  if (
    match.status ===
      "READY_CHECK" &&
    now >
      match.readyDeadline
  ) {
    return {
      ...match,

      status:
        "CANCELLED",

      finishedAt: now,
    };
  }

  if (
    match.status ===
      "MAP_VETO" &&
    match.vetoDeadline !==
      null &&
    now >=
      match.vetoDeadline
  ) {
    const left =
      remaining(match);

    const counts = left.map((map) => match.teams[match.vetoTurn].filter((id) => match.vetoVotes?.[id] === map).length);
    const maximum = Math.max(...counts);
    const tied = left.filter((_, index) => counts[index] === maximum);
    const selected = shuffled(tied, `${match.id}|auto-veto-v3|${match.vetoes.length}`)[0];

    return tick(
      passVeto(
        match,
        now,
        selected,
        null,
      ),
      now,
    );
  }

  // Recover rooms already waiting for the removed manual-start confirmation.
  if (match.status === "IN_PROGRESS" && match.startedAt === null && match.lobbyCode) {
    return { ...match, startedAt: now, lobbyDeadline: null };
  }
  if (
    match.status === "LOBBY_CREATING" &&
    match.lobbyDeadline !==
      null &&
    now >=
      match.lobbyDeadline
  ) {
    return {
      ...match,

      status:
        "CANCELLED",

      finishedAt: now,
    };
  }

  if (
    match.status ===
      "IN_PROGRESS" &&
    match.startedAt !==
      null &&
    now >=
      match.startedAt +
        RESULT_MS
  ) {
    return {
      ...match,

      status:
        "UNDER_REVIEW",

      reviewReason:
        "timeout",

      finishedAt: now,
    };
  }

  return match;
}
