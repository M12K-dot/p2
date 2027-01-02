/**
 * La matière première de l'Atelier : ce que les élèves assemblent pour créer.
 *
 * Personne n'écrit de texte libre ici. Les pièces sont tirées des exercices publiés de la classe :
 * un FAIT relie deux choses (« la Sanaga » et « le plus long fleuve du pays »), avec d'autres
 * réponses du même exercice qui seraient fausses ; une MÉTHODE est une suite d'étapes dans l'ordre.
 * Le serveur sait donc toujours si une création est juste, et rien de blessant ne peut s'y glisser.
 */
import { generate, type GeneratorKey, type Instance } from "../../generators";
import { Rng, type Difficulty } from "../../rng";
import { arenaSeed } from "../../tournament";

/** D'où vient une pièce : de quoi la refabriquer, et vérifier qu'elle est toujours juste. */
export type Source = { g: string; s: number; d: Difficulty };
export type Fait = { n: number; ask: string; left: string; right: string; wrong: string[]; /** Faits nés du même exercice : même numéro. */ p: number; src: Source };
export type Methode = { n: number; ask: string; steps: string[]; src: Source };
/** Une notion : une leçon du programme. `topic` : le sujet d'où viendra la question. */
export type Notion = { topic: string; subject: string; label: string };
export type Stock = { notions: Notion[]; faits: Fait[]; methodes: Methode[] };
/** Ce qu'un mode demande : des notions, des faits dans chacune, et combien d'entre elles (les premières) ont aussi une méthode. */
export type Besoin = { notions: number; faits: number; methodes: number; /** Fausses réponses voulues pour chaque fait. */ pieges?: number };

const MAX = { ask: 170, side: 74, step: 86 }, clean = (x: string) => x.replace(/\s+/g, " ").trim(), fit = (x: string, n: number) => x.length > 0 && x.length <= n;
const VERDICT = /^(vrai|faux|true|false|oui|non|yes|no|juste|right|wrong)\.?$/i;

export type Brut = { ask: string; left: string; right: string; wrong: string[] };
/** Les faits d'un exercice, ou aucun s'il a besoin d'un dessin ou si son texte est trop long pour une carte. */
export function faitsDe(i: Instance): Brut[] {
  if (i.figure) return [];
  const both = clean(`${i.statement} ${i.question}`), ask = both.length <= MAX.ask ? both : clean(i.statement), spec = i.spec, rows: Brut[] = [];
  if (spec.type === "MULTI_STEP" && i.layout !== "copy") for (const p of spec.parts) {
    if (p.spec.type !== "MULTIPLE_CHOICE") return [];
    const s = p.spec, good = s.options.find((o) => o.id === s.correct);
    if (good) rows.push({ ask, left: p.label, right: good.label, wrong: s.options.filter((o) => o.id !== s.correct).map((o) => o.label) });
  }
  else if (spec.type === "PLACE" && !spec.pic.length && !spec.reuse) for (const [zone, chips] of Object.entries(spec.expected)) {
    const at = spec.spots.find((x) => x.id === zone);
    if (at) for (const c of chips.split(",").filter(Boolean)) rows.push({ ask, left: spec.chips.find((x) => x.id === c)!.label, right: at.label, wrong: spec.spots.filter((x) => x.id !== zone && spec.expected[x.id]).map((x) => x.label) });
  }
  else if (spec.type === "MULTIPLE_CHOICE" && !i.layout) {
    const good = spec.options.find((o) => o.id === spec.correct);
    if (good) rows.push({ ask: clean(i.statement), left: i.question, right: good.label, wrong: spec.options.filter((o) => o.id !== spec.correct).map((o) => o.label) });
  }
  const seen = new Set<string>();
  return rows.map((r) => ({ ask: r.ask, left: clean(r.left), right: clean(r.right), wrong: [...new Set(r.wrong.map(clean))].filter((w) => w !== clean(r.right) && fit(w, MAX.side)) }))
    .filter((r) => r.ask.length <= MAX.ask && fit(r.left, MAX.side) && fit(r.right, MAX.side) && r.wrong.length > 0 && !VERDICT.test(r.right) && !seen.has(r.left) && !!seen.add(r.left));
}
/** La méthode d'un exercice à remettre en ordre, étapes dans le bon ordre. */
export function methodeDe(i: Instance): { ask: string; steps: string[] } | null {
  if (i.figure || i.spec.type !== "ORDER") return null;
  const s = i.spec, steps = s.expected.map((id) => clean(s.items.find((x) => x.id === id)!.label)), ask = clean(`${i.statement} ${i.question}`);
  return steps.length >= 4 && new Set(steps).size === steps.length && steps.every((x) => fit(x, MAX.step)) && ask.length <= MAX.ask + 60 ? { ask, steps } : null;
}

const refait = (s: Source): Instance => generate(s.g as GeneratorKey, s.s, s.d);
/** Une pièce sortie d'une ancienne partie est-elle encore juste ? On refait l'exercice dont elle vient. */
export function verifie(f: Pick<Fait, "left" | "right" | "wrong" | "src">): boolean {
  try { return faitsDe(refait(f.src)).some((x) => x.left === f.left && x.right === f.right && f.wrong.every((w) => x.wrong.includes(w))); } catch { return false; }
}

/** Un exercice de la classe, avec la leçon dont il fait partie. */
export type Mine = { g: GeneratorKey; d: Difficulty; topic: string; subject: string; /** Identité de la leçon, son nom, et celui de son chapitre. */ id: string; label: string; chapitre: string };
/** Ce qu'on tire d'un exercice. Gardé en mémoire : le même exercice sert à toutes les parties d'une classe. */
const vu = new Map<string, { faits: number; methode: boolean }>();
function rend(m: Mine): { faits: number; methode: boolean } {
  const key = `${m.g}/${m.d}`; let v = vu.get(key);
  if (!v) { const i = generate(m.g, 1, m.d); v = { faits: faitsDe(i).length, methode: methodeDe(i) !== null }; vu.set(key, v); }
  return v;
}
/**
 * Remplit l'atelier pour une partie. `mines` : exercices permis, groupés par préférence (le panier choisi d'abord,
 * puis de quoi compléter). Les matières tournent. Rend ce qu'il a trouvé : à l'appelant de voir si c'est assez.
 */
export function remplir(mines: readonly (readonly Mine[])[], b: Besoin, difficulty: Difficulty, seed: number): Stock {
  const r = new Rng(arenaSeed(seed, "atelier")), out: Stock = { notions: [], faits: [], methodes: [] }, pris = new Set<string>(), titres = new Set<string>(), proche = (x: Mine, y: Mine) => Math.abs(x.d - difficulty) - Math.abs(y.d - difficulty); let p = 0;
  for (const methode of [true, false]) for (const rang of mines) {
    // une matière choisie qui a peu de méthodes les reprend, plutôt que d'en chercher dans une autre matière
    if (methode && out.methodes.length) break;
    const lecons = new Map<string, Mine[]>(); for (const m of rang) lecons.set(m.id, [...(lecons.get(m.id) ?? []), m]);
    const piles = r.shuffle([...new Set(rang.map((m) => m.subject))].sort()).map((s) => r.shuffle([...lecons.values()].filter((l) => l[0]!.subject === s)));
    // la matière la moins servie passe d'abord, d'un rang à l'autre aussi
    while (piles.some((x) => x.length) && out.notions.length < (methode ? b.methodes : b.notions)) {
      const count = (s: string) => out.notions.filter((n) => n.subject === s).length, left = piles.filter((x) => x.length), pile = left.reduce((a, x) => (count(x[0]![0]!.subject) < count(a[0]![0]!.subject) ? x : a)), lecon = pile.shift()!, head = lecon[0]!;
      if (pris.has(head.id) || titres.has(head.label)) continue;
      const near = r.shuffle(lecon).sort(proche), n = out.notions.length, etapes = near.filter((m) => rend(m).methode).slice(0, 2); if (methode && !etapes.length) continue;
      const faits: Fait[] = [], seen = new Set<string>(), ajoute = (ms: readonly Mine[]) => {
        const sources = ms.filter((m) => rend(m).faits > 0);
        // un exercice de calcul ne donne qu'un fait à la fois : on le retire avec d'autres nombres
        for (let tour = 0; tour < 7; tour++) for (const m of sources) {
          if (faits.length >= (tour < 2 ? Math.max(b.faits, 6) : b.faits)) break;
          const src: Source = { g: m.g, s: arenaSeed(seed, "fait", n, ++p), d: m.d };
          for (const f of r.shuffle(faitsDe(refait(src)))) if (f.wrong.length >= (b.pieges ?? 1) && !seen.has(`${f.ask}|${f.left}`)) { seen.add(`${f.ask}|${f.left}`); faits.push({ n, ...f, wrong: r.shuffle(f.wrong).slice(0, 4), p, src }); }
        }
      };
      ajoute(near); let label = head.label;
      // une leçon a trop peu de faits : son chapitre entier devient le thème
      if ((methode || faits.length) && faits.length < b.faits && !titres.has(head.chapitre)) { label = head.chapitre; ajoute(r.shuffle(rang.filter((m) => m.topic === head.topic && m.id !== head.id)).sort(proche)); }
      if (faits.length < b.faits) continue;
      const methodes = methode ? etapes.flatMap((m, k): Methode[] => { const src: Source = { g: m.g, s: arenaSeed(seed, "methode", n, k), d: m.d }, x = methodeDe(refait(src)); return x ? [{ n, ...x, src }] : []; }) : [];
      if (methode && !methodes.length) continue;
      pris.add(head.id); titres.add(label); out.notions.push({ topic: head.topic, subject: head.subject, label }); out.faits.push(...faits.slice(0, 8)); out.methodes.push(...methodes);
    }
  }
  return out;
}
/** Y a-t-il de quoi jouer ? */
export const assez = (s: Stock, b: Besoin): boolean => s.notions.length >= b.notions && s.methodes.length >= Math.min(1, b.methodes);
