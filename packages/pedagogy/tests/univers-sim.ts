import { Rng } from "../src/rng";
import { stockPour, sujets } from "./atelier-matiere";
import { paquet } from "./cent-cartes-sim";
import { SHAPES, botScore, holdBack, type Engine, type Enonce, type Ev, type Move, type Outcome, type Fact, type Topic } from "../src/univers";

export const TOPICS: Topic[] = [["MATH", "Fractions"], ["MATH", "Aires"], ["HIST", "Royaumes"], ["PHYSICS", "Forces"], ["PHYSICS", "Ondes"], ["CHEMISTRY", "Acides"], ["FR", "Accords"]].map(([subject, label], i) => ({ id: `t${i}`, subject: subject!, label: label!, shapes: SHAPES.filter((_, k) => (k + i) % 2 === 0 || k === i % 5) }));
/** De quoi poser des affirmations : autant qu'un mode en demande, avec des réponses qui se ressemblent. */
export const FACTS: Fact[] = Array.from({ length: 160 }, (_, i) => { const t = TOPICS[i % TOPICS.length]!; return { subject: t.subject, topic: t.label, ask: `Contexte ${i}`, left: `Terme ${i}`, right: `Vrai ${i}`, wrong: [`Faux ${i}a`, `Faux ${i}b`] }; });
/** Les modes qui se jouent avec des cartes reçoivent un vrai paquet de leçons. */
export const avecPaquet = (e: Engine, o: { seed: number; seats: number; short?: boolean; difficulty?: 1 | 2 | 3; rules?: object }) => (e.cartes ? { paquet: paquet(e, o) } : {});
/** Des énoncés d'essai, pour les modes qui en demandent : `n`, à quatre réponses que les signes savent séparer. */
export const enonces = (n: number): Enonce[] => Array.from({ length: n }, (_, k) => { const t = TOPICS[k % TOPICS.length]!, l = k % 2 ? ["12", "7", "40", "3,5"] : ["Un fleuve", "Ocre", "La montagne", "Bas"]; return { topic: t.id, subject: t.subject, texte: `Énoncé ${k + 1}`, reponses: l, bon: k % 4 }; });
/** Un mode de l'Atelier d'Or demande des pièces : de vraies leçons d'une classe, comme sur le serveur. */
export const matiere = (e: Engine, o: { seed: number; seats: number; short?: boolean; rules?: object; topics?: Topic[] }) => { const stock = stockPour(e, o); return { topics: o.topics ?? sujets(stock, TOPICS), ...(stock ? { stock } : {}) }; };
export type Played = { outcome: Outcome; events: Ev[]; states: unknown[]; turns: number };
/** Joue une partie entière avec des guerriers de niveau `skill`. */
export function play(e: Engine, o: { seed: number; seats: number; skill: number | number[]; variant?: string; short?: boolean; difficulty?: 1 | 2 | 3; topics?: Topic[]; rules?: object; /** Les premières places sont de vrais élèves : la règle du raté s'applique à leurs alliés. */ pupils?: number; /** Ou ces places-là, et elles seules. */ eleves?: number[] }): Played {
  const vrai = (i: number) => (o.eleves ? o.eleves.includes(i) : i < (o.pupils ?? 0));
  const r = new Rng(o.seed * 7919 + 1), skill = (i: number) => (Array.isArray(o.skill) ? o.skill[i % o.skill.length]! : o.skill);
  let s = e.setup({ seed: o.seed, seats: Array.from({ length: o.seats }, (_, i) => ({ bot: !vrai(i), skill: skill(i), team: e.teams ? i % 2 : 0 })), ...matiere(e, o), rules: e.rules.parse(o.rules ?? {}), difficulty: o.difficulty ?? 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: o.seed, facts: FACTS, ...avecPaquet(e, o), ...(e.enonces ? { enonces: enonces(99) } : {}) });
  const who = Array.from({ length: o.seats }, (_, i) => ({ student: vrai(i), real: vrai(i), team: e.teams ? i % 2 : 0 }));
  const events: Ev[] = [], states = [s];
  for (let turn = 1; turn < 200; turn++) {
    const moves: Move<unknown>[] = [];
    for (let i = 0; i < o.seats; i++) if (e.active(s, i)) {
      const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? botScore(skill(i), d.difficulty, r) : 1;
      moves.push({ seat: i, choice: c, score, strength: score });
    }
    const kept = holdBack(e, s, moves, who), out = e.resolve(s, kept.moves, r);
    s = out.state; events.push(...kept.events, ...out.events); states.push(s);
    if (out.outcome) return { outcome: out.outcome, events, states, turns: turn };
  }
  throw new Error("partie sans fin");
}
