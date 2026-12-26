/**
 * Matières littéraires du CM2 (français, histoire, géographie, éducation à la
 * citoyenneté, anglais, informatique…) écrites en texte, une fiche par notion.
 *
 *   # chapitre
 *   @ f01 titre de la leçon          (deux notions par leçon)
 *   = fr-nom Titre de la notion
 *   i règle à retenir, qui sert aussi d'indice
 *   T énoncé | consigne              tri : une ligne par zone, « Zone :: mot ; mot ~ pourquoi »
 *   R énoncé | consigne              relier : une ligne par paire, « gauche => droite »
 *   O énoncé | consigne              ordre : « a > b > c » (des étapes peuvent manquer)
 *   P énoncé | consigne              phrases à remettre dans l'ordre : une ligne par phrase, tous les morceaux sont montrés
 *   C énoncé | consigne              carte du Cameroun : une ligne par lieu, « nom @ longitude latitude »
 *
 * Quatre plateaux par notion. Le jeu de base et les trois scènes les prennent
 * à tour de rôle : d'un niveau à l'autre, l'exercice change et s'allonge.
 */
import { order } from "../../core";
import type { Scene, Scenes } from "../cas-kit";
import { type Item, type SciDef, type Shape, type Spot, type Two, def, disc, legende, path, relier, suite, tri } from "../kit";

const two = (s: string): Two => [s, s];
const cut = (s: string, by: string, at: string): [string, string] => { const i = s.indexOf(by); if (i < 0) throw new Error(`« ${by} » manque : ${at}`); return [s.slice(0, i).trim(), s.slice(i + by.length).trim()]; };

// ───────── carte du Cameroun ─────────
/** Contour simplifié, en degrés (longitude, latitude), depuis la frontière nigériane sur la côte. */
const CONTOUR = [[8.5, 4.75], [8.6, 4.85], [8.85, 5.6], [8.85, 5.85], [9.25, 6.45], [9.75, 6.8], [10.15, 7], [10.5, 7.05], [11.05, 6.65], [11.35, 6.5], [11.85, 7.1], [12.05, 7.75], [12.25, 8.4], [12.8, 8.75], [12.95, 9.4], [13.25, 10.1], [13.55, 10.6], [14.05, 11.25], [14.6, 11.5], [14.65, 12.15], [14.2, 12.4], [14.1, 13.05], [14.9, 12.2], [15.05, 11.5], [15.15, 10.95], [15.65, 9.95], [14.4, 9.95], [13.95, 9.6], [14.95, 8.75], [15.45, 7.6], [14.75, 6.4], [14.45, 6], [14.6, 5.05], [15.1, 4], [16.1, 2.95], [16.2, 2.2], [15.1, 1.95], [14.3, 2.2], [13.3, 2.2], [11.35, 2.2], [9.8, 2.3], [9.9, 3.1], [9.6, 3.9], [9.2, 4], [8.95, 4.2], [8.9, 4.5]] as const;
const X = (lon: number) => Math.round((lon - 8.1) * 27 + 60), Y = (lat: number) => Math.round((13.3 - lat) * 27 + 6);
const CARTE: Shape[] = [path(`M${CONTOUR.map(([a, b]) => `${X(a)} ${Y(b)}`).join("L")}z`, "ink", { fill: "soft", w: 2 })];

type Plateau = (nudge: number) => Scene;
function plateau(kind: string, st: Two, q: Two, rows: string[], hints: Two[], at: string): Plateau {
  const long = (s: string, n: number) => { if (s.length > n) throw new Error(`trop long (${s.length}) : ${s}`); return s; };
  if (kind === "T") {
    const bins: Two[] = [], items: Item[] = [];
    rows.forEach((row, b) => { const [zone, list] = cut(row, "::", at); bins.push(two(long(zone, 60))); for (const x of list.split(" ; ")) { const [t, why] = x.split(" ~ ").map((s) => s.trim()); items.push(why ? [long(t!, 80), t!, b, why, why] : [long(t!, 80), t!, b]); } });
    if (new Set(items.map((x) => x[0])).size !== items.length) throw new Error(`étiquette en double : ${at}`);
    return () => (r, d, c) => tri(r, d, c, st, q, bins, items, hints, [4, 6, 8]);
  }
  if (kind === "R") { const pairs = rows.map((row) => { const [a, b] = cut(row, "=>", at); return [two(long(a, 60)), two(long(b, 80))] as const; }); return () => (r, d, c) => relier(r, d, c, st, q, pairs, hints, [3, 4, 5]); }
  if (kind === "O") { const steps = rows.join(" > ").split(" > ").map((s) => two(s.trim())); return () => (r, d, c) => suite(r, d, c, st, q, steps, hints); }
  if (kind === "P") {
    const all = rows.map((row) => row.split(" > ").map((s) => s.trim())).sort((a, b) => a.length - b.length);
    return () => (r, d, c) => {
      // les phrases les plus courtes d'abord ; au niveau 3, les plus longues
      const third = Math.max(2, Math.ceil(all.length / 2)), from = d === 1 ? 0 : d === 2 ? Math.floor((all.length - third) / 2) : all.length - third, words = r.pick(all.slice(from, from + third));
      const o = order(r, words.map((w, i) => [w, i] as const), "asc");
      return { statement: c.t(...st), question: c.t(...q), input: o.input, spec: o.spec, solution: words.map((w, i) => `${i + 1}. ${w}`), hints: hints.map((h) => h[0]) };
    };
  }
  if (kind === "C") {
    const places = rows.map((row) => { const [name, pos] = cut(row, "@", at), [a, b] = pos.split(" ").map(Number); return { name, x: X(a!), y: Y(b!) }; });
    const pic = [...CARTE, ...places.map((p) => disc(p.x, p.y, 3.5, "clay", "clay"))], extra: Two[] = [];
    const spots = places.map((p): Spot => { const left = p.x > 160; return [left ? p.x + 6 : p.x - 88, p.y - 11, 82, 22, p.name, p.name]; });
    return () => (r, d, c) => legende(r, d, c, st, q, pic, [360, 312], spots, extra, hints);
  }
  throw new Error(`plateau inconnu : ${kind}`);
}

export type Fiches = { defs: Record<string, SciDef>; scenes: Scenes; programme: string };
/** `level` CLASS_6 : fiches en anglais du sous-système anglophone. `libre` : les leçons sont composées ailleurs (programmes-fslc.ts), avec d'autres notions. */
export function fiches(subject: string, text: string, o: { level?: "CM2" | "CLASS_6"; libre?: boolean } = {}): Fiches {
  const en = o.level === "CLASS_6";
  const defs: Record<string, SciDef> = {}, scenes: Record<string, readonly Scene[]> = {}, programme = [en ? `@ CM-EN CLASS_6 ${subject} -` : `@ CM-FR CM2 ${subject} -`];
  let lesson: { id: string; title: string; gens: string[] } | null = null, notion: { name: string; title: string; hints: Two[]; boards: { kind: string; head: string; rows: string[] }[] } | null = null;
  const closeNotion = () => {
    if (!notion) return;
    const n = notion, b = n.boards.map((x) => { const [st, q] = cut(x.head, "|", n.name); return plateau(x.kind, two(st), two(q), x.rows, n.hints, n.name)(0); });
    if (b.length !== 4 || !n.hints.length) throw new Error(`${n.name} : quatre plateaux et une règle attendus, ${b.length} trouvés`);
    if (Object.hasOwn(defs, n.name)) throw new Error(`notion en double : ${n.name}`);
    const turn = (k: number): Scene => (r, d, c) => b[(k + d - 1) % 4]!(r, d, c);
    defs[n.name] = def(n.title, n.title, turn(0)); scenes[n.name] = [turn(1), turn(2), turn(3)];
    lesson!.gens.push(n.name); notion = null;
  };
  const closeLesson = () => { closeNotion(); if (!lesson) return; if (lesson.gens.length !== 2 && !o.libre) throw new Error(`${lesson.title} : deux notions attendues`); programme.push(`${lesson.id} ${lesson.gens.join(",")} = ${lesson.title}`); lesson = null; };
  for (const raw of text.split("\n")) {
    const row = raw.trim(); if (!row) continue;
    const m = /^([#@=iTROPC]) (.+)$/.exec(row), rest = m?.[2] ?? "";
    if (m && m[1] === "#") { closeLesson(); programme.push(en ? `# ${rest}` : `# CEP : ${rest}`); }
    else if (m && m[1] === "@") { closeLesson(); const [id, title] = cut(rest, " ", row); lesson = { id, title, gens: [] }; }
    else if (m && m[1] === "=") { closeNotion(); const [name, title] = cut(rest, " ", row); notion = { name, title, hints: [], boards: [] }; }
    else if (m && m[1] === "i") notion!.hints.push(two(rest));
    else if (m && rest.includes(" | ")) notion!.boards.push({ kind: m[1]!, head: rest, rows: [] });
    else { const at = notion?.boards.at(-1); if (!at) throw new Error(`ligne hors plateau : ${row}`); at.rows.push(row); }
  }
  closeLesson();
  return { defs, scenes, programme: o.libre ? "" : `${programme.join("\n")}\n` };
}
