/**
 * Index de tout ce que P2 enseigne : pour chaque compétence, les mots de ses
 * exercices, de ses corrections et de ses fiches. Construit une fois à partir
 * du contenu, sans service extérieur.
 */
import { ARCADE_NAMES, MEMOS, SKILL_NAMES, arcadeKey, baseOfKey, tipText, type BaseName, type Loc } from "../arcade";
import { SCIENCES, isCep, isSecondaire, isSuite, type ScienceName } from "../arcade/sciences";
import { generate } from "../generators";
import { plat } from "./texte";

export type Competence = BaseName | ScienceName;
export const estScience = (c: string): c is ScienceName => Object.hasOwn(SCIENCES, c);
export const nomCompetence = (c: Competence, l: Loc): string => (estScience(c) ? SCIENCES[c]![l] : SKILL_NAMES[c][l === "en" ? 1 : 0]);
export const estCompetence = (c: string): c is Competence => estScience(c) || Object.hasOwn(SKILL_NAMES, c);

const VIDES = new Set((
  "le la les un une des du de d l et ou a au aux en dans sur par pour que qui quoi dont ce cet cette ces son sa ses leur leurs il elle on ne pas plus est sont etre ont avec sans se si y je tu nous vous m n s t c qu j " +
  "donner donne donc alors comme entre chaque tout tous toute toutes fait faire peut bien aussi car puis lui suivant suivante suivants suivantes " +
  "the an of to and or in on at is are be by for with that this it its as from your you we he she his her their not no if then so has have was were which each all one can do does"
).split(" "));

/** Racine grossière : assez pour rapprocher « dérivée », « dériver » et « dérivées ». */
export function racine(m: string): string {
  if (m.length <= 4) return m.replace(/(?<=\w{3})s$/, "");
  return m.replace(/(issement|ements?|ations?|itions?|iques?|ables?|ibles?|euses?|eurs?|ives?|ifs?|ees?|ers?|ez|es|e|s|ing|ed|ly)$/, "").slice(0, 9);
}

export function mots(s: string): string[] {
  const out: string[] = [];
  for (const m of plat(s).match(/[a-z]{2,}|[%√πωλρθφ°∫≤≥]|\^/g) ?? []) if (!VIDES.has(m)) out.push(racine(m));
  return out;
}

type Doc = { tf: Map<string, number>; len: number };
export type Lexique = { docs: Map<Competence, Doc>; idf: Map<string, number>; avg: number };

const caches = new Map<Loc, Lexique>();
export function lexique(l: Loc): Lexique {
  const deja = caches.get(l);
  if (deja) return deja;
  const docs = new Map<Competence, Doc>();
  const ajouter = (c: Competence, texte: string, poids: number) => {
    const d = docs.get(c) ?? { tf: new Map(), len: 0 };
    for (const m of mots(texte)) { d.tf.set(m, (d.tf.get(m) ?? 0) + poids); d.len += poids; }
    docs.set(c, d);
  };
  for (const n of ARCADE_NAMES) {
    if (isCep(n) || isSecondaire(n)) continue; // jeux du CM2, matières en fiches : le lecteur d'épreuves travaille du collège au supérieur
    if (isSuite(n)) continue; // chaque scène pèse autant qu'une compétence : deux fois plus de scènes brouillent le choix de la leçon (mesuré sur les épreuves d'essai)
    const k = arcadeKey(n, l), c = (baseOfKey(k) ?? n) as Competence;
    for (const [d, seed] of [[1, 11], [2, 23], [3, 37]] as const) {
      const i = generate(k, seed, d);
      // Un même exercice répète ses mots : on ne compte qu'une fois par tirage.
      ajouter(c, [...new Set(plat(`${i.statement} ${i.question}`).split(/\s+/))].join(" "), 1);
      ajouter(c, [...new Set(plat(i.solution.join(" ")).split(/\s+/))].join(" "), 0.4);
    }
  }
  for (const [c, m] of Object.entries(MEMOS)) for (const t of m.tips) ajouter(c as BaseName, tipText(t, l), 0.7);
  for (const c of docs.keys()) ajouter(c, nomCompetence(c, l), 6);
  const df = new Map<string, number>();
  for (const d of docs.values()) for (const m of d.tf.keys()) df.set(m, (df.get(m) ?? 0) + 1);
  const N = docs.size, idf = new Map([...df].map(([m, n]) => [m, Math.log(1 + (N - n + 0.5) / (n + 0.5))]));
  const lex = { docs, idf, avg: [...docs.values()].reduce((s, d) => s + d.len, 0) / N };
  caches.set(l, lex);
  return lex;
}

/** Proximité d'un texte avec une compétence (BM25). */
export function proximite(lex: Lexique, c: Competence, ms: readonly string[]): number {
  const d = lex.docs.get(c);
  if (!d) return 0;
  let s = 0;
  for (const m of new Set(ms)) {
    const f = d.tf.get(m);
    if (f) s += lex.idf.get(m)! * ((f * 2.2) / (f + 1.2 * (0.35 + 0.65 * (d.len / lex.avg))));
  }
  return s;
}
