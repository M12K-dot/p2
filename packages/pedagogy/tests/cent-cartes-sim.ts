/** De quoi jouer aux Cent Cartes avec les vrais exercices de P2, sans base : toutes les classes, toutes les matières. */
import { ARCADE_CHAPTERS } from "../src/arcade/build";
import { SCIENCE_CHAPTERS } from "../src/arcade/sciences/build";
import { Rng } from "../src/rng";
import { ENGINES, botScore, cartes, holdBack, type Engine, type Ev, type Move, type Outcome } from "../src/univers";

export type Classe = { nom: string; en: boolean; matieres: Map<string, cartes.Source[][]>; tout: cartes.Source[] };
const CLASSES = new Map<string, Classe>();
let id = 0;
for (const c of [...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS]) if (c.kind === "chapter") {
  const nom = `${c.curriculum} ${c.level}`, k = CLASSES.get(nom) ?? ({ nom, en: c.locale === "en", matieres: new Map(), tout: [] } as Classe);
  const l = [...new Map([...c.lessons.flatMap((x) => x.exercises), ...c.pool].map((x) => [`${x.generator}|${x.difficulty}`, x])).values()].map((x): cartes.Source => ({ generator: x.generator, difficulty: x.difficulty, exerciseId: `e${id++}`, exerciseVersion: 1, skillId: x.skill, chapterId: `${nom}/${c.tracks.join("")}/${c.slug}`, subject: c.subject }));
  k.matieres.set(c.subject, [...(k.matieres.get(c.subject) ?? []), l]); k.tout.push(...l); CLASSES.set(nom, k);
}
export const classes = [...CLASSES.values()];
export const classe = (nom: string) => CLASSES.get(nom)!;
const gardes = new Map<string, cartes.Paquet>();
export function paquet(e: Engine, o: { classe?: string; matiere?: string; chapitre?: number; seed: number; seats: number; short?: boolean; difficulty?: 1 | 2 | 3; rules?: object }): cartes.Paquet {
  const c = classe(o.classe ?? "CM-FR TROISIEME"), m = o.matiere ? c.matieres.get(o.matiere)! : null, cercles = [...(m && o.chapitre !== undefined ? [m[o.chapitre]!] : []), ...(m ? [m.flat()] : []), c.tout];
  const besoin = e.cartes!({ rules: e.rules.parse(o.rules ?? {}), short: o.short ?? false, seats: o.seats }), cle = JSON.stringify([c.nom, o.matiere, o.chapitre, o.seed % 12, o.difficulty ?? 1, besoin]);
  if (!gardes.has(cle)) { if (gardes.size > 400) gardes.clear(); gardes.set(cle, cartes.faisPaquet(cercles, besoin, (o.seed % 12) + 1, o.difficulty ?? 1)); } return gardes.get(cle)!;
}
export const MODES = Object.keys(ENGINES).filter((k) => k.startsWith("cent-cartes/"));
export const moteur = (mode: string) => ENGINES[mode.includes("/") ? mode : `cent-cartes/${mode}`]!;
export type Option = { seed: number; seats: number; skill?: number; variant?: string; short?: boolean; difficulty?: 1 | 2 | 3; calme?: boolean; pupils?: number; rules?: object; classe?: string; matiere?: string; chapitre?: number; /** Réussite imposée, siège par siège. */ force?: (seat: number, turn: number) => number | undefined };
export function depart(e: Engine, o: Option) {
  const r = new Rng(o.seed * 31 + 7), seats = Array.from({ length: o.seats }, (_, i) => ({ bot: i >= (o.pupils ?? 0), skill: i < (o.pupils ?? 0) ? o.skill ?? 0.6 : Math.round((0.45 + 0.47 * r.next() ** 1.25) * 1000) / 1000, team: e.teams ? i % 2 : 0 }));
  return { seats, s: e.setup({ seed: o.seed, seats, topics: [], rules: e.rules.parse(o.rules ?? {}), difficulty: o.difficulty ?? 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? false, week: 1, paquet: paquet(e, o), calme: o.calme ?? false }) };
}
/** Une partie entière : les premières places sont de vrais élèves, qui choisissent comme un guerrier. */
export function joue(e: Engine, o: Option, vu?: (s: unknown, moves: Move<unknown>[], ev: Ev[], turn: number, apres: unknown) => void): { outcome: Outcome; events: Ev[]; turns: number; s: unknown } {
  const r = new Rng(o.seed * 7919 + 1), { seats, s: s0 } = depart(e, o), who = seats.map((x) => ({ student: !x.bot, real: !x.bot, team: x.team })), events: Ev[] = []; let s = s0;
  for (let turn = 1; turn < 60; turn++) {
    const moves: Move<unknown>[] = [];
    seats.forEach((x, i) => { if (!e.active(s, i)) return; const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = o.force?.(i, turn) ?? (d ? botScore(x.skill, d.difficulty, r) : 1); moves.push({ seat: i, choice: c, score, strength: score }); });
    const kept = holdBack(e, s, moves, who), out = e.resolve(s, kept.moves, r), ev = [...kept.events, ...out.events];
    vu?.(s, kept.moves, ev, turn, out.state); s = out.state; events.push(...ev);
    if (out.outcome) return { outcome: out.outcome, events, turns: turn, s };
  }
  throw new Error("partie sans fin");
}
