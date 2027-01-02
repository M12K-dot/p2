/** Une personne devant l'écran des Cités Libres : le choix d'un bon joueur, fait en touchant les mêmes boutons que la page. */
import { expect } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ENGINES, Rng, type generate } from "@p2/pedagogy";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import { complete, fresh, merge, outgoing, type Draft } from "../src/components/univers/cites-libres/choix";
import type { MatchView } from "@/server/univers/service";

export const CITES_LIBRES = Object.keys(ENGINES).filter((k) => k.startsWith("cites-libres/")).map((k) => k.split("/")[1]!);
type Service = typeof import("@/server/univers/service");
/** Touche les champs dans l'ordre de la page jusqu'au choix voulu, puis vérifie qu'il part tel quel. */
export function toucher(v: Pick<MatchView, "mode" | "world">, want: Record<string, unknown>): Draft {
  const goal = Object.fromEntries(Object.entries(want).filter(([, x]) => x !== null)) as Draft; let d = fresh(v); for (let pass = 0; pass < 3; pass++) for (const [k, x] of Object.entries(goal)) if (d[k] !== x) d = merge(v, d, { [k]: x });
  expect(complete(v, d), `${v.mode} ${JSON.stringify(goal)} → ${JSON.stringify(d)}`).toBe(true); expect(outgoing(v, d)).toEqual(goal); return outgoing(v, d);
}
/** Le coup d'un bon joueur, lu dans l'état de la partie : de quoi gagner sans dépendre d'un tirage. */
export async function coup(db: PrismaClient, id: string, v: MatchView): Promise<Record<string, unknown>> {
  const s = (await db.matchState.findUniqueOrThrow({ where: { matchId: id } })).state as { engine: unknown }, e = ENGINES[`cites-libres/${v.mode}`]!; return e.check(s.engine, v.me!, e.bot(s.engine, v.me!, new Rng(v.turn * 97 + v.me!))) as Record<string, unknown>;
}
/** Une manche d'un joueur : regarder, toucher, répondre. */
export async function TOUR(db: PrismaClient, U: Service, who: string, id: string, good: boolean, now: () => Date, tick: (s?: number) => Date, lire: (v: MatchView) => void = () => {}): Promise<MatchView> {
  const look = async () => { const v = (await U.matchView(who, id, { now: now() }))!; lire(v); return v; }; let v = await look();
  if (v.step === "choose") { await U.choose(who, id, v.turn, toucher(v, await coup(db, id, v)), tick()); v = await look(); }
  if (v.step === "answer") {
    const t = await db.matchTurn.findFirstOrThrow({ where: { matchId: id, studentId: who }, orderBy: { turn: "desc" } }), q = t.question as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3 };
    // de rares questions n'ont pas de mauvaise réponse connue de l'outil d'essai : on répond alors juste
    let a: unknown; try { a = answerTo(q.generator, q.seed, q.difficulty, good); } catch { a = answerTo(q.generator, q.seed, q.difficulty, true); } const out = await U.answer(who, id, v.turn, a, 0, tick()); if ("unreadable" in out) throw new Error(out.unreadable); v = await look();
  }
  return v;
}
