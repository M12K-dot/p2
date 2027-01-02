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
 * Et, pour le secondaire :
 *   X énoncé | consigne              texte à trous : le texte, « [mot] » à chaque trou, puis « + intrus ; intrus ~ pourquoi »
 *   V énoncé | consigne              phrases à trous : une phrase par ligne, avec un ou deux « [mots] » ; les mêmes mots peuvent revenir
 *   S énoncé | consigne              mots à toucher : une phrase par ligne, « [mot ou groupe] » à toucher, « {groupe} » qui se touche d'un bloc
 *   F énoncé | consigne              frise : une ligne par événement, « date @ événement », dans l'ordre du temps
 *   G énoncé | consigne              régler : « question => valeur unité | min max pas » (et « | écart » en crans tolérés)
 *   B énoncé | consigne              barres à monter : « nom = valeur » ; l'énoncé permet de trouver chaque valeur
 *   L énoncé | consigne              schéma à légender : « nom-de-planche », puis « + intrus ; intrus »
 *   A, W énoncé | consigne           carte d'Afrique, carte du monde : « nom @ longitude latitude »
 *
 * Quatre plateaux par notion. Le jeu de base et les trois scènes les prennent
 * à tour de rôle : d'un niveau à l'autre, l'exercice change et s'allonge.
 */
import { makeCtx, order } from "../../core";
import type { Scene, Scenes } from "../cas-kit";
import { type Item, type SciDef, type Shape, type Spot, type Two, bars, body, def, dial, disc, gauge, lab, legende, path, relier, suite, tri, txt } from "../kit";
import { CARTES } from "../secondaire/cartes";
import { PLANCHES } from "../secondaire/planches";

const two = (s: string): Two => [s, s];
const cut = (s: string, by: string, at: string): [string, string] => { const i = s.indexOf(by); if (i < 0) throw new Error(`« ${by} » manque : ${at}`); return [s.slice(0, i).trim(), s.slice(i + by.length).trim()]; };

// ───────── carte du Cameroun ─────────
/** Contour simplifié, en degrés (longitude, latitude), depuis la frontière nigériane sur la côte. */
const CONTOUR = [[8.5, 4.75], [8.6, 4.85], [8.85, 5.6], [8.85, 5.85], [9.25, 6.45], [9.75, 6.8], [10.15, 7], [10.5, 7.05], [11.05, 6.65], [11.35, 6.5], [11.85, 7.1], [12.05, 7.75], [12.25, 8.4], [12.8, 8.75], [12.95, 9.4], [13.25, 10.1], [13.55, 10.6], [14.05, 11.25], [14.6, 11.5], [14.65, 12.15], [14.2, 12.4], [14.1, 13.05], [14.9, 12.2], [15.05, 11.5], [15.15, 10.95], [15.65, 9.95], [14.4, 9.95], [13.95, 9.6], [14.95, 8.75], [15.45, 7.6], [14.75, 6.4], [14.45, 6], [14.6, 5.05], [15.1, 4], [16.1, 2.95], [16.2, 2.2], [15.1, 1.95], [14.3, 2.2], [13.3, 2.2], [11.35, 2.2], [9.8, 2.3], [9.9, 3.1], [9.6, 3.9], [9.2, 4], [8.95, 4.2], [8.9, 4.5]] as const;
const X = (lon: number) => Math.round((lon - 8.1) * 27 + 60), Y = (lat: number) => Math.round((13.3 - lat) * 27 + 6);
const CARTE: Shape[] = [path(`M${CONTOUR.map(([a, b]) => `${X(a)} ${Y(b)}`).join("L")}z`, "ink", { fill: "soft", w: 2 })];

type Plateau = (nudge: number) => Scene;
function plateau(kind: string, st: Two, q: Two, rows: string[], hints: Two[], at: string, sec = false): Plateau {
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
    if (sec) { const cases = beside(places, 360, 312); return () => (r, d, c) => legende(r, d, c, st, q, pic, [360, 312], cases, extra, hints); }
    const spots = places.map((p): Spot => { const left = p.x > 160; return [left ? p.x + 6 : p.x - 88, p.y - 11, 82, 22, p.name, p.name]; });
    return () => (r, d, c) => legende(r, d, c, st, q, pic, [360, 312], spots, extra, hints);
  }
  if (kind === "A" || kind === "W") {
    const m = CARTES[kind], places = rows.map((row) => { const [name, pos] = cut(row, "@", at), [a, b] = pos.split(" ").map(Number); if (!Number.isFinite(a) || !Number.isFinite(b)) throw new Error(`position illisible : ${row}`); return { name: long(name, 40), x: m.x(a!), y: m.y(b!) }; });
    const pic = [...m.pic, ...places.map((p) => disc(p.x, p.y, 3.5, "clay", "clay"))], spots = beside(places, m.w, m.h);
    return () => (r, d, c) => legende(r, d, c, st, q, pic, [m.w, m.h], spots, [], hints);
  }
  if (kind === "L") {
    const [name, ...rest] = rows, p = PLANCHES[name!.trim()], extra = rest.flatMap((x) => { if (!x.startsWith("+ ")) throw new Error(`intrus attendus après « + » : ${x}`); return x.slice(2).split(" ; ").map((w) => two(long(w.trim(), 40))); });
    if (!p) throw new Error(`planche inconnue : ${name}`);
    return () => (r, d, c) => legende(r, d, c, st, q, p.pic, [p.w, p.h], p.spots, extra, hints);
  }
  if (kind === "X" || kind === "V") {
    const spare = rows.filter((x) => x.startsWith("+ ")).flatMap((x) => x.slice(2).split(" ; ")).map((x) => x.split(" ~ ").map((s) => s.trim())), lines = rows.filter((x) => !x.startsWith("+ ")).map(gaps), all = lines.flatMap((x) => x.filter((_, i) => i % 2));
    if (!all.length || all.length > (kind === "X" ? 9 : 24)) throw new Error(`${all.length} trous : ${at}`);
    if (kind === "X" && all.length < 5) throw new Error(`cinq trous au moins : ${at}`);
    if (kind === "V" && lines.length < 5) throw new Error(`cinq phrases à trou au moins : ${at}`);
    if (lines.some((x) => x.length < 2)) throw new Error(`phrase sans trou : ${at}`);
    if (kind === "X" && new Set(all).size !== all.length) throw new Error(`deux trous avec le même mot : ${at}`);
    if (spare.some(([w]) => all.includes(w!))) throw new Error(`intrus qui est aussi une réponse : ${at}`);
    [...all, ...spare.map((x) => x[0]!)].forEach((w) => long(w, 40));
    return () => (r, d, c) => {
      // texte suivi : on cache plus de mots à chaque niveau ; phrases séparées : on en montre plus
      const shown = kind === "X" ? lines : r.shuffle(lines).slice(0, Math.min(lines.length, [3, 4, 6][d - 1]!)), words = shown.flatMap((x) => x.filter((_, i) => i % 2)), hide = kind === "X" ? new Set(r.shuffle(words.map((_, i) => i)).slice(0, Math.min(words.length, [3, 5, 9][d - 1]!))) : new Set(words.map((_, i) => i).slice(0, 9));
      let n = -1; const answers: string[] = [], text = shown.map((x) => x.map((t, i) => { if (i % 2 === 0) return t; n++; if (!hide.has(n)) return t; answers.push(t); return `{${answers.length}}`; }).join("")).join("\n");
      const same = new Set(answers).size < answers.length, extra = r.shuffle(spare).slice(0, Math.min(d === 1 && kind === "X" ? 1 : d + 1, 12 - new Set(answers).size)), chips = r.shuffle([...new Set(answers), ...extra.map((x) => x[0]!)]), id = (w: string) => String.fromCharCode(97 + chips.indexOf(w));
      if (chips.length < 2) throw new Error(`au moins deux étiquettes : ${at}`);
      const full = shown.map((x) => x.join(""));
      return body(c, st, q, lab({ type: "PLACE", w: 340, h: 200, text, reuse: same, spots: answers.map((_, i) => ({ id: String(i + 1), x: 0, y: 0, w: 1, h: 1 })), chips: chips.map((w) => ({ id: id(w), label: w })), expected: Object.fromEntries(answers.map((w, i) => [String(i + 1), id(w)])), why: Object.fromEntries(extra.flatMap(([w, why]) => (why ? [[id(w!), why]] : []))) }), full.map(two), hints);
    };
  }
  if (kind === "S") {
    const lines = rows.map((row) => tokens(row, at));
    if (lines.length < 5) throw new Error(`cinq phrases à toucher au moins : ${at}`);
    if (lines.some((x) => !x.some((w) => w[1]))) throw new Error(`phrase sans mot à toucher : ${at}`);
    return () => (r, d, c) => {
      const pick = r.shuffle(lines).slice(0, d + 1);
      return body(c, st, q, lab({ type: "TOUCHE", lines: pick.map((x) => x.map((w) => w[0])), expected: pick.flat().map((w) => (w[1] ? "1" : "0")).join("") }), pick.map((x) => two(`${x.map((w) => w[0]).join(" ")} → ${x.filter((w) => w[1]).map((w) => w[0].replace(/[,.;:!?…]+$/, "")).join(", ")}`)), hints);
    };
  }
  if (kind === "F") {
    const ev = rows.map((row) => { const [date, what] = cut(row, "@", at); return [long(date, 22), long(what, 60)] as const; });
    if (ev.length < 6) throw new Error(`six événements au moins : ${at}`);
    return () => (r, d, c) => {
      // trois, quatre puis cinq événements à placer, entre deux repères déjà posés ; au niveau 3, des dates manquent
      const n = Math.min(ev.length, d + 4), keep = r.shuffle(ev.map((_, i) => i)).slice(0, n).sort((a, b) => a - b), given = new Set(r.shuffle(keep.map((_, i) => i)).slice(0, n - (d + 2))), H = 46, h = n * H + 8, blind = d === 3 ? new Set(r.shuffle(keep.map((_, i) => i).filter((i) => !given.has(i))).slice(0, 2)) : new Set<number>();
      const pic: Shape[] = [path(`M84 6V${h - 6}M78 ${h - 14}L84 ${h - 5}L90 ${h - 14}`, "ink", { w: 3 }), ...keep.flatMap((e, i) => { const y = 8 + i * H + 19; return [disc(84, y, 5, blind.has(i) ? "white" : "sun", "ink"), txt(74, y + 4, blind.has(i) ? "?" : ev[e]![0], ev[e]![0].length > 11 ? 10 : 13, "end")]; })];
      const spots = keep.map((e, i): Spot => [98, 8 + i * H, 256, 38, ev[e]![1], ev[e]![1]]), asked = spots.filter((_, i) => !given.has(i)), chips = r.shuffle(asked.map((s) => s[4]));
      const wrap = (t: string) => { if (t.length <= 38) return [t]; const k = t.lastIndexOf(" ", 38); return [t.slice(0, k), t.slice(k + 1)]; };
      for (const i of given) { const w = wrap(ev[keep[i]!]![1]), y = 8 + i * H + 19; w.forEach((t, k) => pic.push(txt(102, y + 4 + (w.length > 1 ? k * 14 - 7 : 0), t, 12, "start"))); }
      return body(c, st, q, lab({ type: "PLACE", w: 360, h, pic, spots: asked.map((s, i) => ({ id: String(i + 1), x: s[0], y: s[1], w: s[2], h: s[3] })), chips: chips.map((label, i) => ({ id: String.fromCharCode(97 + i), label })), expected: Object.fromEntries(asked.map((s, i) => [String(i + 1), String.fromCharCode(97 + chips.indexOf(s[4]))])) }), keep.map((e) => two(`${ev[e]![0]}${c.l === "en" ? ":" : " :"} ${ev[e]![1]}.`)), hints);
    };
  }
  if (kind === "G") {
    const qs = rows.map((row) => { const [ask, rest] = cut(row, "=>", at), m = /^([−-]?[\d.]+)\s*(.*?) \| ([−-]?[\d.]+) ([−-]?[\d.]+) ([\d.]+)(?: \| (\d+))?$/.exec(rest); if (!m) throw new Error(`réglage illisible : ${row}`); const N = (x: string) => Number(x.replace("−", "-")); return { ask: long(ask, 90), v: N(m[1]!), unit: long(m[2]!, 16), min: N(m[3]!), max: N(m[4]!), step: N(m[5]!), tol: Number(m[6] ?? 0) }; });
    if (qs.length < 5) throw new Error(`cinq réglages au moins : ${at}`);
    if (qs.some((x) => (x.max - x.min) / x.step > 200)) throw new Error(`réglage de plus de 200 crans : ${at}`);
    qs.forEach((x) => dial(x.ask, x.unit, x.v, { min: x.min, max: x.max, step: x.step, tol: x.tol }));
    return () => (r, d, c) => { const pick = r.shuffle(qs).slice(0, d === 1 ? 2 : 3); return body(c, st, q, gauge(...pick.map((x) => dial(x.ask, x.unit, x.v, { min: x.min, max: x.max, step: x.step, tol: x.tol }))), pick.map((x) => two(`${x.ask}${c.l === "en" ? ":" : " :"} ${String(x.v).replace(".", c.l === "en" ? "." : ",")}${x.unit ? ` ${x.unit}` : ""}.`)), hints); };
  }
  if (kind === "B") {
    const v = rows.map((row) => { const [name, n] = cut(row, "=", at); if (!/^\d+$/.test(n)) throw new Error(`barre : un nombre entier attendu (${row})`); return [long(name, 14), Number(n)] as const; });
    if (v.length < 6 || v.length > 8) throw new Error(`six à huit barres : ${at}`);
    const pas = v.map((x) => x[1]).reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0), haut = Math.max(...v.map((x) => x[1]));
    if (haut > 9999 || haut / pas > 40) throw new Error(`barres : le plus grand nombre fait plus de 40 fois le pas commun (${pas}), arrondis ou change d'unité : ${at}`);
    return () => (r, d, c) => { const hide = new Set(r.shuffle(v.map((_, i) => i)).slice(0, d + 1)); return { ...body(c, st, q, bars(c, v.map(([n, k], i) => [two(n), k, !hide.has(i)] as const)), v.map(([n, k]) => two(`${n}${c.l === "en" ? ":" : " :"} ${k}.`)), hints) }; };
  }
  throw new Error(`plateau inconnu : ${kind}`);
}
/** « Hier, il [a plu]. » : texte et trous en alternance. */
const gaps = (row: string): string[] => { const x = row.split(/\[([^\]]+)\]/); if (/[[\]]/.test(x.join(""))) throw new Error(`crochets mal fermés : ${row}`); return x; };
/** Une phrase en mots ; un groupe entre crochets (à toucher) ou accolades (piège) forme un seul bloc, avec la ponctuation collée. */
function tokens(row: string, at: string): (readonly [string, boolean])[] {
  const out: (readonly [string, boolean])[] = [];
  for (const m of row.matchAll(/([^\s[{]*)\[([^\]]+)\](\S*)|([^\s[{]*)\{([^}]+)\}(\S*)|(\S+)/g)) out.push(m[2] ? [`${m[1]}${m[2]}${m[3]}`, true] : m[5] ? [`${m[4]}${m[5]}${m[6]}`, false] : [m[7]!, false]);
  // « mot ! » : la ponctuation séparée reste avec le mot d'avant
  return out.reduce<(readonly [string, boolean])[]>((a, w) => { const p = a.at(-1); if (p && /^[:;!?»…–]+$/.test(w[0])) a[a.length - 1] = [`${p[0]}\u00a0${w[0]}`, p[1]]; else if (p && /(^|\s)«$/.test(p[0])) a[a.length - 1] = [`${p[0]}\u00a0${w[0]}`, w[1]]; else a.push(w); return a; }, []).map((w) => { if (/[[\]{}]/.test(w[0])) throw new Error(`crochets mal placés : ${row} (${at})`); return w; });
}
/** Les étiquettes d'une carte, à côté de leur point, sans se chevaucher ni sortir du cadre. Un lieu sans place passe en premier, et on recommence. */
function beside(places: readonly { name: string; x: number; y: number }[], w: number, h: number): Spot[] {
  const W = 84, H = 26;
  let turn = places.map((_, i) => i), stuck = -1;
  for (let go = 0; go < 40; go++) {
    const taken = new Map<number, [number, number]>(); stuck = -1;
    for (const i of turn) {
      const p = places[i]!, tries: [number, number][] = [];
      for (const dy of [0, -14, 14, -26, 26, -40, 40]) for (const left of p.x > w / 2 ? [true, false] : [false, true]) tries.push([left ? p.x - W - 7 : p.x + 7, p.y - H / 2 + dy]);
      tries.push([p.x - W / 2, p.y - H - 7], [p.x - W / 2, p.y + 7]);
      const ok = tries.find(([x, y]) => x >= 0 && x + W <= w && y >= 0 && y + H <= h && [...taken.values()].every(([a, b]) => x + W <= a || a + W <= x || y + H <= b || b + H <= y) && places.every((o) => o.x < x - 2 || o.x > x + W + 2 || o.y < y - 2 || o.y > y + H + 2));
      if (!ok) { stuck = i; break; }
      taken.set(i, ok);
    }
    if (stuck < 0) return places.map((p, i): Spot => [taken.get(i)![0], taken.get(i)![1], W, H, p.name, p.name]);
    turn = [stuck, ...turn.filter((x) => x !== stuck)];
  }
  throw new Error(`carte : pas de place pour « ${places[stuck]!.name} »`);
}

export type Fiches = { defs: Record<string, SciDef>; scenes: Scenes; programme: string };
/** Classe du secondaire : `@ CM-FR SIXIEME LANGUE_FRANCAISE` ; `tracks` : séries, ou rien. */
export type Classe = { curriculum: "CM-FR" | "CM-EN"; level: string; tracks?: string };
/** Au secondaire, une notion mêle au moins trois sortes de plateaux, et une leçon au moins quatre. */
const sorte = (k: string) => (k === "P" ? "O" : k === "V" ? "X" : k === "A" || k === "W" ? "C" : k);
/** `level` CLASS_6 : fiches en anglais du sous-système anglophone. `libre` : les leçons sont composées ailleurs (programmes-fslc.ts), avec d'autres notions. */
export function fiches(subject: string, text: string, o: { level?: "CM2" | "CLASS_6"; libre?: boolean; classe?: Classe } = {}): Fiches {
  const en = o.level === "CLASS_6";
  const defs: Record<string, SciDef> = {}, scenes: Record<string, readonly Scene[]> = {}, sec = o.classe, programme = [sec ? `@ ${sec.curriculum} ${sec.level} ${subject} ${sec.tracks ?? "-"}` : en ? `@ CM-EN CLASS_6 ${subject} -` : `@ CM-FR CM2 ${subject} -`];
  // cours de langue : les mots ajoutés par P2 (deux-points, étapes cachées, étiquettes de schéma) sont dans la langue étudiée
  const langue = !sec ? null : sec.curriculum === "CM-EN" && subject === "FRENCH" ? makeCtx("fr") : subject === "ANGLAIS" && !["SIXIEME", "CINQUIEME"].includes(sec.level) ? makeCtx("en") : null;
  let lesson: { id: string; title: string; gens: string[]; sortes: Set<string> } | null = null, notion: { name: string; title: string; hints: Two[]; boards: { kind: string; head: string; rows: string[] }[] } | null = null;
  const closeNotion = () => {
    if (!notion) return;
    const n = notion, b = n.boards.map((x) => { const [st, q] = cut(x.head, "|", n.name); return plateau(x.kind, two(st), two(q), x.rows, n.hints, n.name, !!sec)(0); });
    if (b.length !== 4 || !n.hints.length) throw new Error(`${n.name} : quatre plateaux et une règle attendus, ${b.length} trouvés`);
    // « … ~ pourquoi ; suite » : un point-virgule de trop coupe l'explication et crée une fausse étiquette
    if (sec) for (const x of n.boards) for (const l of x.rows) if (l.includes(" :: ") || l.startsWith("+ ")) for (const w of l.replace(/^.*? :: /, "").split(" ; ")) if (/ ~ .*[^.!?…»)]$/.test(w) || w.split("«").length !== w.split("»").length) throw new Error(`${n.name} : étiquette coupée par un point-virgule, ou explication sans point : ${w}`);
    if (sec) { const k = new Set(n.boards.map((x) => sorte(x.kind))); if (k.size < 3) throw new Error(`${n.name} : trois sortes de plateaux au moins, ${[...k].join("")} trouvées`); k.forEach((x) => lesson!.sortes.add(x)); }
    if (Object.hasOwn(defs, n.name)) throw new Error(`notion en double : ${n.name}`);
    const turn = (k: number): Scene => (r, d, c) => b[(k + d - 1) % 4]!(r, d, langue ?? c);
    defs[n.name] = def(n.title, n.title, turn(0)); scenes[n.name] = [turn(1), turn(2), turn(3)];
    lesson!.gens.push(n.name); notion = null;
  };
  const closeLesson = () => { closeNotion(); if (!lesson) return; if (lesson.gens.length !== 2 && !o.libre) throw new Error(`${lesson.title} : deux notions attendues`); if (sec && lesson.sortes.size < 4) throw new Error(`${lesson.title} : quatre sortes de plateaux au moins`); programme.push(`${lesson.id} ${lesson.gens.join(",")} = ${lesson.title}`); lesson = null; };
  for (const raw of text.split("\n")) {
    const row = raw.trim(); if (!row) continue;
    const m = (sec ? /^([#@=iTROPCXVSFGBLAW]) (.+)$/ : /^([#@=iTROPC]) (.+)$/).exec(row), rest = m?.[2] ?? "";
    if (m && m[1] === "#") { closeLesson(); programme.push(en || sec ? `# ${rest}` : `# CEP : ${rest}`); }
    else if (m && m[1] === "@") { closeLesson(); const [id, title] = cut(rest, " ", row); lesson = { id, title, gens: [], sortes: new Set() }; }
    else if (m && m[1] === "=") { closeNotion(); const [name, title] = cut(rest, " ", row); notion = { name, title, hints: [], boards: [] }; }
    else if (m && m[1] === "i") notion!.hints.push(two(rest));
    else if (m && rest.includes(" | ")) notion!.boards.push({ kind: m[1]!, head: rest, rows: [] });
    else { const at = notion?.boards.at(-1); if (!at) throw new Error(`ligne hors plateau : ${row}`); at.rows.push(row); }
  }
  closeLesson();
  return { defs, scenes, programme: o.libre ? "" : `${programme.join("\n")}\n` };
}
