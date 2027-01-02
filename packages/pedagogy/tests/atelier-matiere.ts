/** De la vraie matière pour les essais de l'Atelier : les exercices d'une classe, comme le serveur les tire de la base. */
import { ARCADE_CHAPTERS, SCIENCE_CHAPTERS } from "../src/arcade-content";
import { isExtraChapter, isMemoChapter } from "../src/arcade/prefix";
import { remplir, type Mine, type Stock } from "../src/univers/atelier-d-or";
import type { Engine, Topic } from "../src/univers";

const mines = new Map<string, Mine[]>();
export function minesDe(level: string, curriculum = "CM-FR"): Mine[] {
  const key = `${curriculum}/${level}`; let out = mines.get(key);
  if (!out) {
    // comme sur le serveur : les chapitres de la classe, plus les exercices de méthode rangés à part, rendus à leur leçon par la compétence
    const own = [...ARCADE_CHAPTERS, ...SCIENCE_CHAPTERS].filter((c) => c.level === level && c.curriculum === curriculum && !isMemoChapter(c.slug)), names = new Map(own.flatMap((c) => c.skills.map((s) => [s.code, s.name] as const))), home = new Map<string, (typeof own)[number]>(), all = (c: (typeof own)[number]) => [...new Map([...c.pool, ...c.lessons.flatMap((l) => l.exercises)].map((e) => [`${e.generator}/${e.difficulty}/${e.skill}`, e])).values()];
    for (const c of own) if (!isExtraChapter(c.slug)) for (const e of all(c)) if (!home.has(e.skill)) home.set(e.skill, c);
    out = own.flatMap(all).flatMap((e): Mine[] => { const h = home.get(e.skill); return h ? [{ g: e.generator, d: e.difficulty, topic: `c:${h.slug}`, subject: h.subject, id: e.skill, label: names.get(e.skill) ?? e.skill, chapitre: h.title }] : []; }); mines.set(key, out);
  }
  return out;
}
export const CLASSES = [["QUATRIEME", "CM-FR"], ["TERMINALE", "CM-FR"], ["CM2", "CM-FR"], ["FORM_3", "CM-EN"]] as const;
const stocks = new Map<string, Stock>();
/** Le stock qu'un mode demande, tiré d'une vraie classe. */
export function stockPour(e: Engine, o: { seed: number; seats: number; short?: boolean; rules?: object; classe?: readonly [string, string] }): Stock | undefined {
  if (!e.stock) return undefined;
  const b = e.stock({ seats: o.seats, short: o.short ?? false, rules: e.rules.parse(o.rules ?? {}) }), c = o.classe ?? CLASSES[o.seed % CLASSES.length]!, key = `${o.seed % 24}/${c}/${JSON.stringify(b)}`; let s = stocks.get(key);
  if (!s) { s = remplir([minesDe(c[0], c[1])], b, 1, (o.seed % 24) + 1); stocks.set(key, s); } return structuredClone(s);
}
export const sujets = (s: Stock | undefined, sinon: Topic[]): Topic[] => (s ? [...new Map(s.notions.map((n) => [n.topic, { id: n.topic, subject: n.subject, label: n.label, shapes: ["calculer"] } as Topic])).values()] : sinon);
