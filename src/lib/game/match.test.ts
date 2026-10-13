import { describe, expect, it } from "vitest";
import * as M from "./match";
import { findMatch, tolerance } from "./queue";
import { rankRows, rewardSlots } from "./ranking";
import type { LiveMatch, Team } from "./types";
import { publicView, viewFor } from "./view";
import { individualDelta } from "./elo";

const T0 = 1_700_000_000_000;
const ids = Array.from({ length: 12 }, (_, i) => `p${i}`);
const fresh = () => M.createMatch("m1", 1, T0, ids.map((id, i) => ({ id, mm: 900 + i * 20 })));
const ready = () => ids.reduce((m, id) => M.accept(m, T0 + 1, id), fresh());
const remaining = (m: LiveMatch) => m.maps.filter((x) => !m.vetoes.some((v) => v.map === x));
function vetoed() {
  let m = ready();
  while (m.status === "MAP_VETO") {
    const team = m.teams[m.vetoTurn].slice(0, 4);
    const map = remaining(m)[0];
    for (const pid of team) m = M.veto(m, T0 + 2, pid, map);
  }
  return m;
}
const started = () => {
  const m = vetoed();
  return M.setLobbyCode(m, T0 + 3, m.hostId!, "MSK-1234");
};
const unlocked = () => {
  const m = started();
  return { m, t: m.startedAt! + m.lockMs };
};
const votes = (m: LiveMatch, t: number, n: number, team: Team, from = 0) =>
  ids.slice(from, from + n).reduce((x, id) => M.voteResult(x, t, id, team), m);

describe("votação segura", () => {
  it("permite ao autor remover e substituir o print mantendo os votos", () => {
    const { m, t } = unlocked();
    const voted = M.voteResult(m, t, ids[0], "A");
    const attached = M.attachEvidence(voted, t, ids[0], "wrong.webp");
    const removed = M.removeEvidence(attached, t, ids[0], "wrong.webp");
    expect(removed.evidence).toBeNull();
    expect(removed.evidenceBy).toBeUndefined();
    expect(removed.evidenceAt).toBeUndefined();
    expect(removed.resultVotes).toEqual(voted.resultVotes);
    expect(M.attachEvidence(removed, t, ids[0], "correct.webp").evidence).toBe("correct.webp");
  });
  it("não remove print alheio, desatualizado, sem autor ou de partida concluída", () => {
    const { m, t } = unlocked();
    const attached = M.attachEvidence(m, t, ids[0], "proof.webp");
    expect(M.removeEvidence(attached, t, ids[1], "proof.webp")).toBe(attached);
    expect(M.removeEvidence(attached, t, ids[0], "old.webp")).toBe(attached);
    const legacy = { ...attached, evidenceBy: undefined };
    expect(M.removeEvidence(legacy, t, ids[0], "proof.webp")).toBe(legacy);
    const done = M.complete(attached, "A", t);
    expect(M.removeEvidence(done, t, ids[0], "proof.webp")).toBe(done);
    expect(M.removeEvidence(attached, t - 1, ids[0], "proof.webp")).toBe(attached);
  });
  it("fecha empate com 7 votos e print, sem pontos ou vencedor", () => {
    const { m, t } = unlocked();
    let draw = ids.slice(0, 7).reduce((x, id) => M.voteResult(x, t, id, "DRAW"), m);
    expect(draw.status).toBe("IN_PROGRESS");
    draw = M.attachEvidence(draw, t, ids[0], "proof.png");
    expect(draw.status).toBe("COMPLETED");
    expect(draw.draw).toBe(true);
    expect(draw.winner).toBeNull();
    expect(Object.values(draw.deltas!)).toEqual(Array(12).fill(0));
  });
  it("empate respeita bloqueio, participação, retirada e visão pública", () => {
    const { m, t } = unlocked();
    expect(M.voteResult(m, t - 1, ids[0], "DRAW")).toBe(m);
    expect(M.voteResult(m, t, "outsider", "DRAW")).toBe(m);
    const voted = M.voteResult(m, t, ids[0], "DRAW");
    expect(viewFor(voted, ids[0]).voteCount.DRAW).toBe(1);
    expect(M.voteResult(voted, t, ids[0], "DRAW").resultVotes).toEqual({});
    expect(M.voteResult(voted, t, ids[0], "B").resultVotes[ids[0]]).toBe("B");
    expect(publicView(voted, "outsider").resultVotes).toEqual({});
  });
  it("divide 4 votos por resultado e encaminha revisão sem confundir empate", () => {
    const { m, t } = unlocked();
    const outcomes = ["A", "B", "DRAW"] as const;
    const split = ids.reduce((x, id, i) => M.voteResult(x, t, id, outcomes[Math.floor(i / 4)]), m);
    expect(split.status).toBe("UNDER_REVIEW");
    expect(split.draw).not.toBe(true);
  });
  it("inicia ao informar a sala e não cancela por falta de confirmação manual", () => {
    const v = vetoed();
    const m = M.setLobbyCode(v, T0 + 3, v.hostId!, "MSK-1234");
    expect(m.startedAt).toBe(T0 + 3);
    expect(m.lobbyDeadline).toBeNull();
    expect(M.tick(m, T0 + 900_000).status).toBe("IN_PROGRESS");
    const old = {...m,startedAt:null,lobbyDeadline:T0+4};
    const recovered=M.tick(old,T0+900_000);
    expect(recovered.status).toBe("IN_PROGRESS");
    expect(recovered.startedAt).toBe(T0+900_000);
    expect(recovered.lobbyDeadline).toBeNull();
  });
  it("retira voto repetido ou explicitamente limpo e permite trocar time", () => {
    const {m, t} = unlocked();
    const a = M.voteResult(m, t, ids[0], "A");
    expect(M.voteResult(a, t, ids[0], "A").resultVotes[ids[0]]).toBeUndefined();
    expect(M.voteResult(a, t, ids[0], null).resultVotes[ids[0]]).toBeUndefined();
    expect(M.voteResult(a, t, ids[0], "B").resultVotes[ids[0]]).toBe("B");
  });
});
describe("fila", () => {
  it(
    "faixa de MM abre devagar e trava em 400",
    () => {
      expect(
        tolerance(0),
      ).toBe(50);

      expect(
        tolerance(
          60_000,
        ),
      ).toBe(100);

      expect(
        tolerance(
          180_000,
        ),
      ).toBe(200);

      expect(
        tolerance(
          600_000,
        ),
      ).toBe(400);

      expect(
        tolerance(
          3_600_000,
        ),
      ).toBe(400);
    },
  );

  it(
    "âncora é quem espera mais e pega os 12 mais próximos",
    () => {
      const q =
        Array.from(
          {
            length: 14,
          },
          (_, i) => ({
            playerId:
              `q${i}`,

            mm:
              1000 +
              i * 10,

            rankScore:
              1000,

            joinedAt:
              T0 + i,
          }),
        );

      expect(
        findMatch(
          q,
          T0 +
            120_000,
        ),
      ).toEqual(
        q
          .slice(
            0,
            12,
          )
          .map(
            (entry) =>
              entry.playerId,
          ),
      );
    },
  );

  it(
    "níveis de MM distantes só se juntam quando a faixa abre",
    () => {
      const q = [
        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `a${i}`,

            mm: 900,

            rankScore:
              1000,

            joinedAt:
              T0,
          }),
        ),

        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `b${i}`,

            mm: 1200,

            rankScore:
              1000,

            joinedAt:
              T0,
          }),
        ),
      ];

      expect(
        findMatch(
          q,
          T0,
        ),
      ).toBeNull();

      expect(
        findMatch(
          q,
          T0 +
            240_000,
        ),
      ).toBeNull();

      expect(
        findMatch(
          q,
          T0 +
            300_000,
        ),
      ).toHaveLength(
        12,
      );
    },
  );

  it(
    "Platinum nunca joga com Celestial mesmo após fila longa",
    () => {
      const q = [
        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `plat${i}`,

            mm: 1000,

            rankScore:
              900,

            joinedAt:
              T0,
          }),
        ),

        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `cel${i}`,

            mm: 1000,

            rankScore:
              1200,

            joinedAt:
              T0,
          }),
        ),
      ];

      expect(
        findMatch(
          q,
          T0 +
            3_600_000,
        ),
      ).toBeNull();
    },
  );

  it(
    "Diamond só joga com Celestial depois de 3 minutos",
    () => {
      const q = [
        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `dia${i}`,

            mm: 1000,

            rankScore:
              1000,

            joinedAt:
              T0,
          }),
        ),

        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `cel${i}`,

            mm: 1000,

            rankScore:
              1200,

            joinedAt:
              T0,
          }),
        ),
      ];

      expect(
        findMatch(
          q,
          T0 +
            179_999,
        ),
      ).toBeNull();

      expect(
        findMatch(
          q,
          T0 +
            180_000,
        ),
      ).toHaveLength(
        12,
      );
    },
  );

  it(
    "Diamond só joga com OAA depois de 10 minutos",
    () => {
      const q = [
        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `dia${i}`,

            mm: 1000,

            rankScore:
              1000,

            joinedAt:
              T0,
          }),
        ),

        ...Array.from(
          {
            length: 6,
          },
          (_, i) => ({
            playerId:
              `oaa${i}`,

            mm: 1000,

            rankScore:
              1400,

            joinedAt:
              T0,
          }),
        ),
      ];

      expect(
        findMatch(
          q,
          T0 +
            599_999,
        ),
      ).toBeNull();

      expect(
        findMatch(
          q,
          T0 +
            600_000,
        ),
      ).toHaveLength(
        12,
      );
    },
  );
});

describe("ready check", () => {
  it("abre 6x6 com 60s", () => {
    const m = fresh();
    expect(m.status).toBe("READY_CHECK");
    expect(m.teams.A).toHaveLength(6);
    expect(new Set([...m.teams.A, ...m.teams.B]).size).toBe(12);
    expect(m.readyDeadline).toBe(T0 + M.READY_MS);
  });
  it("só jogador da partida confirma, uma vez", () => {
    const m = fresh();
    expect(M.accept(m, T0 + 1, "intruso")).toBe(m);
    const a = M.accept(m, T0 + 1, "p0");
    expect(M.accept(a, T0 + 2, "p0")).toBe(a);
  });
  it("12/12 abre o veto com 3 mapas distintos", () => {
    const m = ready();
    expect(m.status).toBe("MAP_VETO");
    expect(new Set(m.maps).size).toBe(3);
    expect(m.vetoTurn).toBe("A");
    expect(m.vetoDeadline).toBe(T0 + 1 + M.VETO_MS);
  });
  it("timeout cancela; tick é idempotente e sobrevive a JSON", () => {
    const c = M.tick(fresh(), T0 + 60_001);
    expect(c.status).toBe("CANCELLED");
    expect(M.tick(c, T0 + 60_001)).toBe(c);
    expect(M.tick(JSON.parse(JSON.stringify(fresh())), T0 + 60_001)).toEqual(c);
  });
});

describe("veto", () => {
  it("waits for four distinct teammates voting for the same map", () => {
    let m = ready();
    const map = m.maps[0];
    for (const pid of m.teams.A.slice(0,3)) m = M.veto(m,T0+2,pid,map);
    expect(m.vetoes).toHaveLength(0);
    m = M.veto(m,T0+3,m.teams.A[0],map);
    expect(m.vetoes).toHaveLength(0);
    m = M.veto(m,T0+4,m.teams.A[3],map);
    expect(m.vetoes[0].map).toBe(map);
    expect(m.vetoVotes).toEqual({});
  });
  it("uses the most voted map at thirty seconds and rejects late votes", () => {
    let m = ready();
    expect(M.VETO_MS).toBe(30_000);
    const map = m.maps[1];
    m = M.veto(m,T0+2,m.teams.A[0],map);
    expect(M.veto(m,m.vetoDeadline!,m.teams.A[1],m.maps[0])).toBe(m);
    expect(M.tick(m,m.vetoDeadline!).vetoes[0].map).toBe(map);
  });
  it("time errado ou mapa inválido não vale", () => {
    const m = ready();
    expect(M.veto(m, T0 + 2, m.teams.B[0], m.maps[0])).toBe(m);
    expect(M.veto(m, T0 + 2, m.teams.A[0], "nao-existe")).toBe(m);
  });
  it("2 vetos: sobra 1 mapa e o host é um dos 12", () => {
    const m = vetoed();
    expect(m.status).toBe("LOBBY_CREATING");
    expect(m.vetoes.map((v) => v.team)).toEqual(["A", "B"]);
    expect(remaining(m)).toEqual([m.selectedMap]);
    expect(ids).toContain(m.hostId);
    expect(m.lobbyDeadline).toBe(T0 + 2 + M.LOBBY_MS);
  });
  it("tempo estourado: o sistema veta", () => {
    const a = M.tick(ready(), ready().vetoDeadline!);
    expect(a.vetoes).toHaveLength(1);
    expect(a.vetoes[0].by).toBeNull();
    expect(M.tick(a, a.vetoDeadline!).status).toBe("LOBBY_CREATING");
  });
});

describe("lobby", () => {
  it("accepts a room name with spaces and accents, only after the host submits it", () => {
    const m = vetoed();
    expect(m.startedAt).toBeNull();
    const started = M.setLobbyCode(m,T0+3,m.hostId!,"Sala Moska — teste");
    // Punctuation is restricted, but names with spaces and accents are supported.
    expect(started).toBe(m);
    const valid = M.setLobbyCode(m,T0+3,m.hostId!,"Sala São Paulo 1");
    expect(valid.status).toBe("IN_PROGRESS");
    expect(valid.lobbyCode).toBe("Sala São Paulo 1");
  });
  it("só o host manda código, e código válido", () => {
    const m = vetoed();
    const other = ids.find((x) => x !== m.hostId)!;
    expect(M.setLobbyCode(m, T0 + 3, other, "MSK-1")).toBe(m);
    expect(M.setLobbyCode(m, T0 + 3, m.hostId!, "ab")).toBe(m);
    const s = started();
    expect(s.status).toBe("IN_PROGRESS");
    expect(s.lobbyCode).toBe("MSK-1234");
    expect(s.startedAt).toBe(T0 + 3);
  });
  it("sem código em 10 min: cancela", () => {
    const m = vetoed();
    expect(M.tick(m, m.lobbyDeadline!).status).toBe("CANCELLED");
  });
});

describe("resultado", () => {
  it("lower points earn more and lose less relative to lobby average", () => {
    expect(individualDelta(800, 1000, true)).toBe(24);
    expect(individualDelta(800, 1000, false)).toBe(-15);
    expect(individualDelta(1000, 1000, true)).toBe(16);
    expect(individualDelta(1200, 1000, true)).toBe(15);
    expect(individualDelta(10000, 1000, true)).toBe(15);
    expect(individualDelta(1200, 1000, false)).toBe(-24);
    expect(individualDelta(-10000, 1000, false)).toBe(-15);
    expect(individualDelta(-10000, 1000, true)).toBe(27);
    expect(individualDelta(10000, 1000, false)).toBe(-31);
  });
  it("uses saved individual season points for completion, including after serialization", () => {
    const match = M.createMatch("individual", 1, T0, ids.map((id,i)=>({id,mm:1000,points:i<6?800:1200})));
    delete match.scoringVersion; // Existing matches retain the original rule.
    const saved = JSON.parse(JSON.stringify(match)) as LiveMatch;
    const average = 1000;
    for (const winner of ["A","B"] as const) {
      const done = M.complete(saved,winner,T0+1);
      for (const id of ids) expect(done.deltas![id]).toBe(individualDelta(saved.startingPoints![id],average,saved.teams[winner].includes(id)));
    }
  });
  it("new matches use frozen team difficulty, not individual leaderboard points", () => {
    const match = M.createMatch("difficulty", 1, T0, ids.map((id,i)=>({id,mm:1000,points:i<6?800:1200})));
    const saved = JSON.parse(JSON.stringify(match)) as LiveMatch;
    expect(saved.scoringVersion).toBe("TEAM_DIFFICULTY_V1");
    saved.strength = { A: 1000, B: 1100 };
    const done = M.complete(saved, "A", T0 + 1);
    for (const id of saved.teams.A) expect(done.deltas![id]).toBe(26);
    for (const id of saved.teams.B) expect(done.deltas![id]).toBe(-26);
  });
  it("travado antes do lock e time inválido não vale", () => {
    const { m, t } = unlocked();
    expect(M.voteResult(m, t - 1, "p0", "A")).toBe(m);
    expect(M.voteResult(m, t, "p0", "C" as Team)).toBe(m);
    expect(M.attachEvidence(m, t - 1, "p0", "k.webp")).toBe(m);
  });
  it("7 votos + print fecham, Elo igual pro time e soma zero", () => {
    const { m, t } = unlocked();
    const x = votes(m, t, 7, "A");
    expect(x.status).toBe("IN_PROGRESS");
    const done = M.attachEvidence(x, t, "p0", "k.webp");
    expect(done.status).toBe("COMPLETED");
    expect(done.winner).toBe("A");
    expect(Object.values(done.deltas!).reduce((a, b) => a + b, 0)).toBe(0);
    expect(new Set(done.teams.A.map((p) => done.deltas![p])).size).toBe(1);
    expect(done.deltas![done.teams.A[0]]).toBeGreaterThan(0);
  });
  it("6x6 vai pra revisão", () => {
    const { m, t } = unlocked();
    const x = votes(votes(m, t, 6, "A"), t, 6, "B", 6);
    expect(x.status).toBe("UNDER_REVIEW");
    expect(x.reviewReason).toBe("split");
  });
  it("90 min sem fechar vai pra revisão", () => {
    const m = started();
    const x = M.tick(m, m.startedAt! + M.RESULT_MS);
    expect(x.status).toBe("UNDER_REVIEW");
    expect(x.reviewReason).toBe("timeout");
  });
  it("8 pedidos cancelam, 7 não", () => {
    const m = started();
    const seven = ids.slice(0, 7).reduce((x, id) => M.voteCancel(x, T0 + 4, id), m);
    expect(seven.status).toBe("IN_PROGRESS");
    expect(M.voteCancel(seven, T0 + 4, "p7").status).toBe("CANCELLED");
  });
});

describe("visão do jogador", () => {
  it("ready check não revela ninguém, nem depois de cancelado", () => {
    const m = M.accept(fresh(), T0 + 1, "p3");
    const v = viewFor(m, "p0");
    expect(v.playerIds).toEqual([]);
    expect(v.teams).toEqual({ A: [], B: [] });
    expect(v.readyCount).toBe(1);
    expect(v.readyIds).toEqual([]);
    expect(viewFor(m, "p3").readyIds).toEqual(["p3"]);
    expect(viewFor(M.tick(m, T0 + 60_001), "p0").playerIds).toEqual([]);
  });
  it("no veto revela os times; votos mostram só o próprio", () => {
    expect(viewFor(ready(), "p0").playerIds).toHaveLength(12);
    const { m, t } = unlocked();
    const v = viewFor(votes(m, t, 3, "A"), "p0");
    expect(v.resultVotes).toEqual({ p0: "A" });
    expect(v.voteCount).toEqual({ A: 3, B: 0, DRAW: 0 });
  });
});

describe("ranking", () => {
  it("MSK é pulado e a vaga desce", () => {
    const rows = Array.from({ length: 14 }, (_, i) => ({ tags: (i === 1 || i === 4 ? ["MSK"] : []) as ("PRO" | "MSK")[] }));
    const slots = rewardSlots(rows);
    expect(slots.size).toBe(10);
    expect(slots.has(1)).toBe(false);
    expect(slots.has(11)).toBe(true);
  });
  it("desempate: pontos, vitórias, nome", () => {
    const p = (name: string) => ({
  id: name,
  name,
  nickname: null,
  rank: "gold" as const,
  tags: [],
  playRole: "FLEX" as const,
  favoriteHeroes: [],
  inMd10: false,
});
    const r = rankRows([
      { player: p("b"), points: 1000, wins: 1, losses: 0 },
      { player: p("a"), points: 1000, wins: 1, losses: 0 },
      { player: p("c"), points: 1000, wins: 2, losses: 1 },
      { player: p("d"), points: 1016, wins: 1, losses: 0 },
    ]);
    expect(r.map((x) => x.player.id)).toEqual(["d", "c", "a", "b"]);
    expect(r[0].position).toBe(1);
  });
});

describe("correções da revisão", () => {
  it("print: o primeiro fica, ninguém troca depois", () => {
    const { m, t } = unlocked();
    const a = M.attachEvidence(m, t, "p0", "primeiro.webp");
    expect(a.evidenceBy).toBe("p0");
    expect(a.evidenceAt).toBe(t);
    expect(M.attachEvidence(a, t, "p1", "troca.webp")).toBe(a);
  });
  it("quem não está na partida não vê código, votos nem pedidos de cancelamento", () => {
    const { m, t } = unlocked();
    const x = M.voteCancel(votes(m, t, 3, "A"), t, "p5");
    const out = publicView(x, "fora");
    expect(out.lobbyCode).toBeNull();
    expect(out.resultVotes).toEqual({});
    expect(out.cancelYes).toEqual([]);
    expect(out.voteCount).toEqual({ A: 3, B: 0, DRAW: 0 });
    expect(publicView(x, "p0").lobbyCode).toBe("MSK-1234");
    expect(publicView(fresh(), "fora").playerIds).toEqual([]);
  });
});
