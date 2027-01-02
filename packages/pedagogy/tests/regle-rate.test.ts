/** La règle de tous les univers : une réponse ratée ne fait rien avancer, pas même par les autres. */
import { describe, expect, it } from "vitest";
import { holdBack, type Demand, type Move, type Who } from "../src/univers";

type C = { act: string };
const asks = { demand: (_s: null, _i: number, c: C): Demand | null => (c.act === "voter" ? null : { topic: null, difficulty: 1 }) };
const pupil = (team = 0): Who => ({ student: true, real: true, team }), gone = (team = 0): Who => ({ student: true, real: false, team }), fighter = (team = 0): Who => ({ student: false, real: false, team });
const mv = (seat: number, score: number, act = "frapper"): Move<C> => ({ seat, choice: { act }, score, strength: score });
const acting = (moves: Move<C>[]) => moves.filter((m) => m.choice).map((m) => m.seat);

describe("une réponse ratée", () => {
  it("l'élève rate : les guerriers de son camp retiennent leur coup, et lui seul l'apprend", () => {
    const r = holdBack(asks, null, [mv(0, 0.5), mv(1, 1), mv(2, 1)], [pupil(), fighter(), fighter()]);
    expect(acting(r.moves)).toEqual([0]); expect(r.moves[1]).toEqual({ seat: 1, choice: null, score: 0, strength: 0 }); expect(r.events).toEqual([{ k: "retenue", to: [0] }]);
  });
  it("il suffit d'un élève qui réussit pour que son camp avance", () => {
    const moves = [mv(0, 0.6), mv(1, 1), mv(2, 0)], r = holdBack(asks, null, moves, [pupil(), fighter(), pupil()]);
    expect(r.moves).toEqual(moves); expect(r.events).toEqual([]);
  });
  it("le camp d'en face, sans élève, joue normalement ; avec un élève qui rate, il attend aussi", () => {
    const moves = [mv(0, 0), mv(1, 1), mv(2, 1), mv(3, 1)];
    expect(acting(holdBack(asks, null, moves, [pupil(0), fighter(1), fighter(0), fighter(1)]).moves)).toEqual([0, 1, 3]);
    const both = holdBack(asks, null, [mv(0, 0), mv(1, 0), mv(2, 1), mv(3, 1)], [pupil(0), pupil(1), fighter(0), fighter(1)]);
    expect(acting(both.moves)).toEqual([0, 1]); expect(both.events).toEqual([{ k: "retenue", to: [0] }, { k: "retenue", to: [1] }]);
  });
  it("un élève absent, remplacé par un guerrier, ne compte pas comme un élève qui réussit", () => {
    expect(acting(holdBack(asks, null, [mv(0, 1), mv(1, 1)], [gone(), fighter()]).moves)).toEqual([]);
  });
  it("un choix sans question n'est jamais retenu, et n'ouvre pas la voie aux autres", () => {
    expect(acting(holdBack(asks, null, [mv(0, 1, "voter"), mv(1, 1, "voter"), mv(2, 1)], [pupil(), fighter(), fighter()]).moves)).toEqual([0, 1]);
  });
  it("`camp` : null pour qui joue pour lui seul, ou un camp caché lu dans la partie", () => {
    const moves = [mv(0, 0), mv(1, 1), mv(2, 1)], who = [pupil(), fighter(), fighter()];
    expect(holdBack({ ...asks, camp: () => null }, null, moves, who).moves).toEqual(moves);
    expect(acting(holdBack({ ...asks, camp: (_s, i) => (i === 2 ? 1 : 0) }, null, moves, who).moves)).toEqual([0, 2]);
  });
});
