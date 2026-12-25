/**
 * Plateaux de laboratoire (physique et chimie) : l'élève monte un circuit,
 * équilibre une équation, trace des forces, assemble une molécule, règle un
 * appareil, mène une expérience… Le serveur corrige la construction elle-même
 * (loi des nœuds, conservation des atomes, moments, isomorphisme de graphes),
 * jamais une simple ressemblance avec « la » réponse.
 *
 * Même contrat que boards.ts : la réponse est une courte chaîne, et `labView`
 * n'envoie au navigateur que de quoi dessiner, jamais la réponse attendue.
 */
import { z } from "zod";

export type Two = readonly [fr: string, en: string];
export type LabGrade = { ok: boolean; score: number; given: string; expected: string; fb?: Two } | { unreadable: Two };

// ───────── dessin en données ─────────

const Tone = z.enum(["ink", "sun", "clay", "leaf", "mute", "line", "soft", "red", "blue", "white", "none"]);
export type Tone = z.infer<typeof Tone>;
const Shape = z.union([
  z.object({ d: z.string().max(900), stroke: Tone.optional(), fill: Tone.optional(), w: z.number().optional(), dash: z.boolean().optional() }),
  z.object({ text: z.string().max(60), x: z.number(), y: z.number(), size: z.number().optional(), at: z.enum(["start", "middle", "end"]).optional(), tone: Tone.optional() }),
]);
export type Shape = z.infer<typeof Shape>;
const Pic = z.array(Shape).max(80);

const num = (x: number, digits: number, en: boolean) => {
  const s = Math.abs(x).toFixed(digits), [i, f] = s.split(".") as [string, string?];
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, en ? "," : " ");
  return `${x < 0 && Number(s) !== 0 ? "−" : ""}${g}${f ? (en ? "." : ",") + f : ""}`;
};
/** Nombre de décimales utiles d'un pas de graduation. */
const digitsOf = (step: number, min = 0) => { for (let d = 0; d < 7; d++) if ([step, min].every((v) => Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) < 1e-6)) return d; return 7; };

// ───────── 1. poser des étiquettes sur un dessin ou dans des zones ─────────

const Place = z.object({
  type: z.literal("PLACE"), w: z.number(), h: z.number(), pic: Pic.default([]),
  spots: z.array(z.object({ id: z.string().regex(/^[1-9]$/), x: z.number(), y: z.number(), w: z.number(), h: z.number(), label: z.string().max(60).default(""), many: z.boolean().default(false) })).min(1).max(9),
  chips: z.array(z.object({ id: z.string().regex(/^[a-z]$/), label: z.string().min(1).max(80), color: z.string().max(9).optional() })).min(2).max(12),
  /** Zone → étiquettes. Une étiquette absente est un intrus. */
  expected: z.record(z.string(), z.string()),
  /** Une même étiquette peut servir plusieurs fois (anneaux de couleur). */
  reuse: z.boolean().default(false),
  /** Étiquette → pourquoi elle va là. */
  why: z.record(z.string(), z.string().max(220)).default({}),
}).refine((s) => Object.entries(s.expected).every(([k, v]) => s.spots.some((p) => p.id === k) && v.split(",").filter(Boolean).every((c) => s.chips.some((x) => x.id === c))), "étiquette ou zone inconnue");

const parsePlace = (raw: string) => new Map(raw.split(";").filter(Boolean).map((p) => { const [k, v] = p.split("="); return [k ?? "", (v ?? "").split(",").filter(Boolean)] as const; }));
function gradePlace(s: z.infer<typeof Place>, raw: string): LabGrade {
  const got = parsePlace(raw), want = parsePlace(Object.entries(s.expected).map(([k, v]) => `${k}=${v}`).join(";"));
  const label = new Map(s.chips.map((c) => [c.id, c.label])), spot = new Map(s.spots.map((p) => [p.id, p]));
  for (const [k, v] of got) if (!spot.has(k) || v.some((c) => !label.has(c)) || (!spot.get(k)!.many && v.length > 1)) return { unreadable: ["Pose chaque étiquette dans une zone.", "Put each card in a zone."] };
  const flat = [...got.values()].flat();
  if (!s.reuse && new Set(flat).size !== flat.length) return { unreadable: ["Une étiquette ne peut être posée qu'une fois.", "A card can only be used once."] };
  const wanted = [...want].flatMap(([k, v]) => v.map((c) => [k, c] as const)), spare = !s.reuse && s.chips.length > wanted.length;
  const single = s.spots.filter((p) => !p.many);
  if (single.some((p) => want.has(p.id) && !got.get(p.id)?.length) || (!spare && !s.reuse && flat.length < s.chips.length)) return { unreadable: [spare || s.reuse ? "Remplis chaque zone." : "Pose toutes les étiquettes.", spare || s.reuse ? "Fill every zone." : "Place every card."] };
  const good = wanted.filter(([k, c]) => got.get(k)?.includes(c)).length, extra = flat.length - good;
  const show = (m: Map<string, readonly string[]>) => s.spots.map((p, i) => `${p.label || i + 1} : ${(m.get(p.id) ?? []).map((c) => label.get(c)).join(", ") || "∅"}`).join(" · ");
  const given = show(got), expected = show(want);
  if (good === wanted.length && extra === 0) return { ok: true, score: 1, given: expected, expected };
  const bad = [...got].flatMap(([k, v]) => v.filter((c) => !want.get(k)?.includes(c)))[0] ?? wanted.find(([k, c]) => !got.get(k)?.includes(c))![1];
  const why = s.why[bad];
  return { ok: false, score: Math.max(0, good / Math.max(wanted.length, flat.length)) * 0.98, given, expected, ...(why ? { fb: [`« ${label.get(bad)} » : ${why}`, `"${label.get(bad)}": ${why}`] as const } : {}) };
}

// ───────── 2. régler des appareils ─────────

export const SKINS = ["thermo", "verre", "aiguille", "ressort", "curseur", "ph", "compteur", "pression"] as const;
/** Valeur = min + k × step ; on ne transmet que des crans entiers. */
const Dial = z.object({ label: z.string().max(90), unit: z.string().max(16), min: z.number(), step: z.number().positive(), n: z.int().min(2).max(400), skin: z.enum(SKINS), start: z.int().min(0), expected: z.int().min(0), tol: z.int().min(0).default(0), pit: z.array(z.object({ k: z.int(), why: z.string().max(220) })).max(4).default([]) })
  .refine((g) => g.expected <= g.n && g.start <= g.n, "cran hors de l'appareil");
export type Dial = z.infer<typeof Dial>;
const Gauge = z.object({ type: z.literal("GAUGE"), gauges: z.array(Dial).min(1).max(4), pic: Pic.optional(), w: z.number().default(320), h: z.number().default(120) });
const dialText = (g: Dial, k: number, en: boolean) => `${num(g.min + k * g.step, digitsOf(g.step, g.min), en)}${g.unit ? ` ${g.unit}` : ""}`;
function gradeDials(gs: Dial[], raw: string, en: boolean): LabGrade {
  const ks = raw.split(";").map(Number);
  if (ks.length !== gs.length || ks.some((k, i) => !Number.isInteger(k) || k < 0 || k > gs[i]!.n)) return { unreadable: ["Règle chaque appareil.", "Set every instrument."] };
  const text = (f: (g: Dial, i: number) => number) => gs.map((g, i) => `${gs.length > 1 ? `${g.label} : ` : ""}${dialText(g, f(g, i), en)}`).join(" · ");
  const given = text((_, i) => ks[i]!), expected = text((g) => g.expected), hit = gs.map((g, i) => Math.abs(g.expected - ks[i]!) <= g.tol), good = hit.filter(Boolean).length;
  if (good === gs.length) return { ok: true, score: 1, given, expected };
  const i = hit.indexOf(false), g = gs[i]!, k = ks[i]!, why = g.pit.find((p) => Math.abs(p.k - k) <= g.tol);
  const low = k < g.expected;
  return { ok: false, score: gs.length > 1 ? (good / gs.length) * 0.98 : 0, given, expected, fb: why ? [why.why, why.why] : [`${gs.length > 1 ? `${g.label} : t` : "T"}on réglage est trop ${low ? "bas" : "haut"}.`, `${gs.length > 1 ? `${g.label}: y` : "Y"}our setting is too ${low ? "low" : "high"}.`] };
}

// ───────── 3. tracer des vecteurs ─────────

export const CELL = 20;
const Vect = z.object({
  type: z.literal("VECT"), cols: z.int().min(4).max(20), rows: z.int().min(4).max(16), pic: Pic.default([]), scale: z.string().max(60).default(""),
  /** Origine en carreaux, composantes en carreaux, y vers le haut. */
  arrows: z.array(z.object({ label: z.string().max(24), x: z.number(), y: z.number(), dx: z.int(), dy: z.int(), fixed: z.boolean().default(false), tone: Tone.default("ink"), /** « dir » : seule la direction et le sens comptent. */ mode: z.enum(["exact", "dir"]).default("exact") })).min(1).max(6),
}).refine((s) => s.arrows.some((a) => !a.fixed), "aucune flèche à tracer");
const vecText = (dx: number, dy: number, dir: boolean): Two => {
  if (!dx && !dy) return ["vecteur nul", "zero vector"];
  const h: Two = dx > 0 ? ["à droite", "right"] : ["à gauche", "left"], v: Two = dy > 0 ? ["en haut", "up"] : ["en bas", "down"];
  const part = (n: number, t: Two): Two => [`${dir ? "" : `${Math.abs(n)} `}${t[0]}`, `${dir ? "" : `${Math.abs(n)} `}${t[1]}`];
  const a = dx ? part(dx, h) : null, b = dy ? part(dy, v) : null;
  return a && b ? [`${a[0]}, ${b[0]}`, `${a[1]}, ${b[1]}`] : (a ?? b)!;
};
function gradeVect(s: z.infer<typeof Vect>, raw: string, en: boolean): LabGrade {
  const L = en ? 1 : 0, todo = s.arrows.filter((a) => !a.fixed), ps = raw.split(";").map((p) => p.split(",").map(Number));
  if (ps.length !== todo.length || ps.some((p) => p.length !== 2 || p.some((v) => !Number.isInteger(v) || Math.abs(v) > 20))) return { unreadable: ["Trace chaque flèche.", "Draw every arrow."] };
  const hit = todo.map((a, i) => { const [x, y] = ps[i] as [number, number]; return a.mode === "exact" ? x === a.dx && y === a.dy : x * a.dy === y * a.dx && x * a.dx + y * a.dy > 0; });
  const txt = (f: (a: (typeof todo)[number], i: number) => Two) => todo.map((a, i) => `${a.label} : ${f(a, i)[L]}`).join(" · ");
  const given = txt((a, i) => vecText(ps[i]![0]!, ps[i]![1]!, a.mode === "dir")), expected = txt((a) => vecText(a.dx, a.dy, a.mode === "dir")), good = hit.filter(Boolean).length;
  if (good === todo.length) return { ok: true, score: 1, given, expected };
  const i = hit.indexOf(false), a = todo[i]!, [x, y] = ps[i] as [number, number], dot = x * a.dx + y * a.dy, cross = x * a.dy - y * a.dx;
  const fb: Two = !x && !y ? [`${a.label} n'est pas nul ici.`, `${a.label} is not zero here.`]
    : !a.dx && !a.dy ? [`${a.label} est nul ici : ramène la pointe sur l'origine.`, `${a.label} is zero here: bring the tip back to the origin.`]
    : cross === 0 && dot < 0 ? [`${a.label} : bonne direction, mais le sens est inversé.`, `${a.label}: right line, but it points the wrong way.`]
    : cross === 0 ? [`${a.label} : bonne direction et bon sens, mais pas la bonne longueur.`, `${a.label}: it points the right way, but the length is wrong.`]
    : [`${a.label} : la direction n'est pas la bonne.`, `${a.label}: the direction is not right.`];
  return { ok: false, score: Math.max(good / todo.length, cross === 0 && dot > 0 && todo.length === 1 ? 0.4 : 0) * 0.98, given, expected, fb };
}

// ───────── 4. tracer un graphique point par point ─────────

const Plot = z.object({
  type: z.literal("PLOT"), xs: z.array(z.string().max(8)).min(3).max(9), xTitle: z.string().max(40), yTitle: z.string().max(40), ymin: z.number().default(0), step: z.number().positive(), n: z.int().min(3).max(60),
  expected: z.array(z.int()).min(3).max(9), given: z.array(z.boolean()), tol: z.int().min(0).max(3).default(0), join: z.enum(["line", "smooth"]).default("line"),
}).refine((s) => s.expected.length === s.xs.length && s.given.length === s.xs.length && s.given.some((g) => !g) && s.expected.every((k) => k >= 0 && k <= s.n), "graphique invalide");
function gradePlot(s: z.infer<typeof Plot>, raw: string, en: boolean): LabGrade {
  const ks = raw.split(",").map(Number);
  if (ks.length !== s.xs.length || ks.some((k) => !Number.isInteger(k) || k < 0 || k > s.n)) return { unreadable: ["Place chaque point.", "Place every point."] };
  const free = s.xs.map((_, i) => i).filter((i) => !s.given[i]), hit = free.filter((i) => Math.abs(ks[i]! - s.expected[i]!) <= s.tol), d = digitsOf(s.step, s.ymin);
  const txt = (v: number[]) => s.xs.map((x, i) => `${x} → ${num(s.ymin + v[i]! * s.step, d, en)}`).join(" · ");
  const given = txt(ks), expected = txt(s.expected);
  if (hit.length === free.length) return { ok: true, score: 1, given, expected };
  const i = free.find((j) => !hit.includes(j))!, low = ks[i]! < s.expected[i]!;
  return { ok: false, score: (hit.length / free.length) * 0.98, given, expected, fb: [`Pour ${s.xs[i]}, ton point est trop ${low ? "bas" : "haut"}.`, `At ${s.xs[i]}, your point is too ${low ? "low" : "high"}.`] };
}

// ───────── 5. équilibrer ─────────

const Species = z.object({ f: z.string().min(1).max(40), atoms: z.record(z.string(), z.int()), q: z.int().default(0) });
export type Species = z.infer<typeof Species>;
const Balance = z.object({
  type: z.literal("BALANCE"), left: z.array(Species).min(1).max(5), right: z.array(Species).max(5).default([]),
  /** « charge » : assembler des ions pour un composé neutre. */
  goal: z.enum(["atoms", "charge"]).default("atoms"), max: z.int().min(2).max(20).default(9), readout: z.boolean().default(false), arrow: z.string().max(4).default("→"),
  expected: z.array(z.int().positive()).min(2).max(10),
}).refine((s) => balanced(s, s.expected) === null && s.expected.length === s.left.length + s.right.length && s.expected.every((c) => c <= s.max), "équation non équilibrée");
type BalanceT = { left: Species[]; right: Species[]; goal: "atoms" | "charge" };
/** null si tout est conservé ; sinon l'élément (ou la charge) fautif, avec ses deux totaux. */
export function balanced(s: BalanceT, k: number[]): { what: string; l: number; r: number } | null {
  const sum = (xs: Species[], off: number, f: (x: Species) => number) => xs.reduce((t, x, i) => t + f(x) * (k[off + i] ?? 0), 0);
  if (s.goal === "atoms") for (const el of [...new Set([...s.left, ...s.right].flatMap((x) => Object.keys(x.atoms)))]) {
    const l = sum(s.left, 0, (x) => x.atoms[el] ?? 0), r = sum(s.right, s.left.length, (x) => x.atoms[el] ?? 0);
    if (l !== r) return { what: el, l, r };
  }
  const l = sum(s.left, 0, (x) => x.q), r = sum(s.right, s.left.length, (x) => x.q);
  return l === r ? null : { what: "charge", l, r };
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
function gradeBalance(s: z.infer<typeof Balance>, raw: string): LabGrade {
  const k = raw.split(",").map(Number), n = s.left.length + s.right.length;
  if (k.length !== n || k.some((x) => !Number.isInteger(x) || x < 0 || x > s.max)) return { unreadable: ["Règle chaque nombre.", "Set every number."] };
  const side = (xs: Species[], off: number, c: number[]) => xs.map((x, i) => `${c[off + i] === 1 ? "" : `${c[off + i]} `}${x.f}`).join(" + ");
  const txt = (c: number[]) => (s.right.length ? `${side(s.left, 0, c)} ${s.arrow} ${side(s.right, s.left.length, c)}` : side(s.left, 0, c));
  const given = txt(k), expected = txt(s.expected);
  if (k.some((x) => x === 0)) return { ok: false, score: 0, given, expected, fb: ["Chaque espèce doit apparaître : aucun nombre ne peut être 0.", "Every species must appear: no number can be 0."] };
  const bad = balanced(s, k);
  if (bad) {
    const el = bad.what === "charge";
    return { ok: false, score: 0, given, expected, fb: s.goal === "charge" ? [`La charge totale vaut ${bad.l > 0 ? "+" : "−"}${Math.abs(bad.l)} : elle doit être nulle.`, `The total charge is ${bad.l > 0 ? "+" : "−"}${Math.abs(bad.l)}: it must be zero.`]
      : el ? [`Les charges ne sont pas égales : ${bad.l} à gauche, ${bad.r} à droite.`.replace(/-/g, "−"), `The charges do not match: ${bad.l} on the left, ${bad.r} on the right.`.replace(/-/g, "−")]
      : [`${bad.what} n'est pas conservé : ${bad.l} à gauche, ${bad.r} à droite.`, `${bad.what} is not conserved: ${bad.l} on the left, ${bad.r} on the right.`] };
  }
  const g = k.reduce(gcd), g0 = s.expected.reduce(gcd);
  if (g > g0) return { ok: false, score: 0.5, given, expected, fb: [`C'est équilibré, mais tous les nombres se divisent par ${g} : prends les plus petits.`, `It balances, but every number divides by ${g}: use the smallest ones.`] };
  return { ok: true, score: 1, given, expected };
}

// ───────── 6. compter : couches, cases, nucléons, exposants ─────────

const Count = z.object({
  type: z.literal("COUNT"), style: z.enum(["rings", "boxes", "list", "nucleus"]), centre: z.string().max(12).default(""),
  items: z.array(z.object({ label: z.string().max(40), min: z.int().default(0), max: z.int(), expected: z.int(), given: z.boolean().default(false), color: z.string().max(9).optional() })).min(1).max(8),
  /** Résultats d'erreurs fréquentes : « 2,8,0 » → explication. */
  pit: z.array(z.object({ v: z.string(), why: z.string().max(220) })).max(4).default([]),
}).refine((s) => s.items.every((i) => i.expected >= i.min && i.expected <= i.max) && s.items.some((i) => !i.given), "compteurs invalides");
function gradeCount(s: z.infer<typeof Count>, raw: string): LabGrade {
  const v = raw.replace(/−/g, "-").split(",").map(Number);
  if (v.length !== s.items.length || v.some((x, i) => !Number.isInteger(x) || x < s.items[i]!.min || x > s.items[i]!.max)) return { unreadable: ["Règle chaque compteur.", "Set every counter."] };
  const txt = (xs: number[]) => s.items.map((it, i) => `${it.label} : ${String(xs[i]).replace("-", "−")}`).join(" · ");
  const want = s.items.map((i) => i.expected), free = s.items.map((_, i) => i).filter((i) => !s.items[i]!.given), good = free.filter((i) => v[i] === want[i]).length, given = txt(v), expected = txt(want);
  if (good === free.length) return { ok: true, score: 1, given, expected };
  const why = s.pit.find((p) => p.v === v.join(","))?.why, i = free.find((j) => v[j] !== want[j])!, low = v[i]! < want[i]!;
  return { ok: false, score: (good / free.length) * 0.98, given, expected, fb: why ? [why, why] : [`${s.items[i]!.label} : c'est trop ${low ? "peu" : "grand"}.`, `${s.items[i]!.label}: that is too ${low ? "few" : "many"}.`] };
}

// ───────── 7. assembler une molécule ─────────

export const VALENCE: Record<string, number> = { H: 1, C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1, I: 1, S: 2, P: 3, Na: 1 };
const Molecule = z.object({
  type: z.literal("MOLECULE"), cols: z.int().min(2).max(9), rows: z.int().min(1).max(6), palette: z.array(z.string()).min(1).max(6),
  /** Les H des carbones (et de O, N) se complètent tout seuls : formule semi-développée. */
  implicitH: z.boolean(), start: z.string().max(200).default(""), /** Molécules acceptées : toutes les écritures d'un même graphe se valent. */ expected: z.array(z.string().max(220)).min(1).max(12), name: z.string().max(80).default(""),
}).refine((s) => s.expected.every((e) => { const m = parseMol(e); return m !== null && m.atoms.length > 0 && !valenceFault(m, s.implicitH); }), "molécule attendue invalide");
type Mol = { atoms: { el: string; at: string }[]; bonds: { a: string; b: string; n: number }[] };
/** « C00,C10,O20|00101,10201 » : élément + colonne + ligne ; liaison = deux positions + ordre. */
export function parseMol(raw: string): Mol | null {
  const [a = "", b = ""] = raw.split("|");
  const atoms = a.split(",").filter(Boolean).map((t) => /^([A-Z][a-z]?)(\d\d)$/.exec(t)), bonds = b.split(",").filter(Boolean).map((t) => /^(\d\d)(\d\d)([1-3])$/.exec(t));
  if (atoms.some((m) => !m || !(m[1]! in VALENCE)) || bonds.some((m) => !m)) return null;
  const mol: Mol = { atoms: atoms.map((m) => ({ el: m![1]!, at: m![2]! })), bonds: bonds.map((m) => ({ a: m![1]!, b: m![2]!, n: Number(m![3]) })) };
  const at = new Set(mol.atoms.map((x) => x.at));
  if (at.size !== mol.atoms.length || mol.bonds.some((x) => x.a === x.b || !at.has(x.a) || !at.has(x.b))) return null;
  if (new Set(mol.bonds.map((x) => [x.a, x.b].sort().join())).size !== mol.bonds.length) return null;
  return mol;
}
const degree = (m: Mol, at: string) => m.bonds.reduce((t, b) => t + (b.a === at || b.b === at ? b.n : 0), 0);
function valenceFault(m: Mol, implicitH: boolean): { el: string; have: number; want: number } | null {
  for (const x of m.atoms) { const have = degree(m, x.at), want = VALENCE[x.el]!; if (have > want || (!implicitH && have < want)) return { el: x.el, have, want }; }
  return null;
}
const connected = (m: Mol) => { const seen = new Set([m.atoms[0]!.at]), todo = [m.atoms[0]!.at]; while (todo.length) { const x = todo.pop()!; for (const b of m.bonds) { const y = b.a === x ? b.b : b.b === x ? b.a : null; if (y && !seen.has(y)) { seen.add(y); todo.push(y); } } } return seen.size === m.atoms.length; };
/** Même graphe, à l'emplacement près. Les cycles à liaisons alternées (benzène) s'équivalent aussi. */
export function sameMol(p: Mol, q: Mol): boolean {
  if (p.atoms.length !== q.atoms.length || p.bonds.length !== q.bonds.length) return false;
  const n = p.atoms.length, mat = (m: Mol) => { const ix = new Map(m.atoms.map((a, i) => [a.at, i])), M = Array.from({ length: n }, () => new Array<number>(n).fill(0)); for (const b of m.bonds) { const i = ix.get(b.a)!, j = ix.get(b.b)!; M[i]![j] = M[j]![i] = b.n; } return M; };
  const A = mat(p), B = mat(q), map = new Array<number>(n).fill(-1), used = new Array<boolean>(n).fill(false);
  const sig = (M: number[][], m: Mol, i: number) => `${m.atoms[i]!.el}${[...M[i]!].filter(Boolean).sort().join("")}`;
  const go = (i: number): boolean => {
    if (i === n) return true;
    for (let j = 0; j < n; j++) {
      if (used[j] || sig(A, p, i) !== sig(B, q, j)) continue;
      let ok = true;
      for (let k = 0; k < i && ok; k++) ok = A[i]![k] === B[j]![map[k]!];
      if (!ok) continue;
      map[i] = j; used[j] = true;
      if (go(i + 1)) return true;
      used[j] = false;
    }
    return false;
  };
  return go(0);
}
const SUBS = "₀₁₂₃₄₅₆₇₈₉", sub = (n: number) => (n === 1 ? "" : [...String(n)].map((c) => SUBS[Number(c)]).join(""));
/** Formule brute, H implicites compris, dans l'ordre C, H, puis alphabétique. */
export function formulaOf(m: Mol, implicitH: boolean): string {
  const c = new Map<string, number>(), add = (e: string, n: number) => { if (n) c.set(e, (c.get(e) ?? 0) + n); };
  for (const a of m.atoms) { add(a.el, 1); if (implicitH && a.el !== "H") add("H", Math.max(0, VALENCE[a.el]! - degree(m, a.at))); }
  const hasC = c.has("C"), order = [...c.keys()].sort((x, y) => (hasC ? Number(y === "C") - Number(x === "C") || Number(y === "H") - Number(x === "H") : 0) || x.localeCompare(y));
  return order.map((e) => `${e}${sub(c.get(e)!)}`).join("");
}
function gradeMolecule(s: z.infer<typeof Molecule>, raw: string): LabGrade {
  const m = parseMol(raw);
  if (!m || !m.atoms.length) return { unreadable: ["Pose au moins un atome.", "Place at least one atom."] };
  const wants = s.expected.map((e) => parseMol(e)!), W = formulaOf(wants[0]!, s.implicitH), G = formulaOf(m, s.implicitH), expected = s.name ? `${s.name} (${W})` : W;
  const v = valenceFault(m, s.implicitH);
  if (v) return { ok: false, score: 0, given: G, expected, fb: [`Un atome ${v.el} a ${v.have} liaison${v.have > 1 ? "s" : ""} : il doit en former ${v.want}.`, `One ${v.el} atom has ${v.have} bond${v.have === 1 ? "" : "s"}: it must form ${v.want}.`] };
  if (!connected(m)) return { ok: false, score: 0, given: G, expected, fb: ["Ta molécule est en plusieurs morceaux : relie tous les atomes.", "Your molecule is in several pieces: join all the atoms."] };
  if (wants.some((w) => sameMol(m, w))) return { ok: true, score: 1, given: expected, expected };
  if (G === W) return { ok: false, score: 0.4, given: G, expected, fb: ["Bonne formule brute, mais les atomes ne sont pas reliés dans le bon ordre : c'est un isomère.", "Right molecular formula, but the atoms are not joined in the right order: it is an isomer."] };
  return { ok: false, score: 0, given: G, expected, fb: [`Ta molécule est ${G} ; il fallait ${W}.`, `Your molecule is ${G}; it should be ${W}.`] };
}

// ───────── 8. monter un circuit ─────────

const Kind = z.enum(["pile", "lampe", "res", "amp", "volt", "inter", "ouvert", "diode", "diodeR", "fil", "moteur"]);
export type CompKind = z.infer<typeof Kind>;
const Comp = z.object({ id: z.string().regex(/^[a-z]$/), kind: Kind, value: z.number().default(0), label: z.string().max(30) });
const Slot = z.object({ id: z.string().regex(/^[1-9]$/), a: z.string(), b: z.string(), x1: z.number(), y1: z.number(), x2: z.number(), y2: z.number(), fixed: Comp.optional() });
const Check = z.discriminatedUnion("k", [
  /** Toutes les lampes brillent. */ z.object({ k: z.literal("lit") }),
  /** Retirer une lampe éteint les autres (série) ou non (dérivation). */ z.object({ k: z.literal("serial") }), z.object({ k: z.literal("indep") }),
  /** Résistance équivalente vue par le générateur, en ohms. */ z.object({ k: z.literal("req"), v: z.number() }),
  /** Intensité débitée par le générateur, en ampères. */ z.object({ k: z.literal("current"), v: z.number() }),
  /** L'ampèremètre lit le courant de ce dipôle ; le voltmètre, sa tension. */ z.object({ k: z.literal("ampOf"), slot: z.string() }), z.object({ k: z.literal("voltOf"), slot: z.string() }),
]);
const Circuit = z.object({
  type: z.literal("CIRCUIT"), w: z.number(), h: z.number(), wires: z.array(z.string().max(200)).max(20), slots: z.array(Slot).min(2).max(9),
  palette: z.array(Comp.extend({ count: z.int().min(1).max(4).default(1) })).min(1).max(7), checks: z.array(Check).min(1).max(5), expected: z.string().max(120),
});
type CircuitT = z.infer<typeof Circuit>;
type Placed = { slot: z.infer<typeof Slot>; comp: z.infer<typeof Comp> };
const R_OF: Record<CompKind, (v: number) => number> = { pile: () => 0, lampe: (v) => v || 10, res: (v) => v, moteur: (v) => v || 10, amp: () => 1e-6, volt: () => 1e9, inter: () => 1e-6, ouvert: () => 1e12, diode: () => 1e-6, diodeR: () => 1e-6, fil: () => 1e-6 };
/** Résout le montage, diodes comprises : une diode ne laisse passer que dans son sens (a → b, ou b → a pour « diodeR »). */
export function solveCircuit(ps: Placed[]): Map<string, { u: number; i: number }> | null {
  const blocked = new Set<string>();
  for (let turn = 0; ; turn++) {
    const x = solveLinear(ps.map((p) => (blocked.has(p.slot.id) ? { ...p, comp: { ...p.comp, kind: "ouvert" as const } } : p)));
    if (!x || turn > 6) return x;
    const back = ps.filter((p) => !blocked.has(p.slot.id) && ((p.comp.kind === "diode" && x.get(p.slot.id)!.i < -1e-6) || (p.comp.kind === "diodeR" && x.get(p.slot.id)!.i > 1e-6)));
    if (!back.length) return x;
    for (const p of back) blocked.add(p.slot.id);
  }
}
/** Loi des nœuds, en flottants : tensions et courants de chaque dipôle posé (convention récepteur, de a vers b). */
function solveLinear(ps: Placed[]): Map<string, { u: number; i: number }> | null {
  const names = [...new Set(ps.flatMap((p) => [p.slot.a, p.slot.b]))], ix = new Map(names.map((n, i) => [n, i])), n = names.length, piles = ps.filter((p) => p.comp.kind === "pile"), N = n + piles.length;
  const M = Array.from({ length: N }, () => new Array<number>(N + 1).fill(0));
  for (let i = 0; i < n; i++) M[i]![i]! += 1e-13; // fixe le potentiel d'un morceau isolé
  for (const p of ps) { if (p.comp.kind === "pile") continue; const g = 1 / R_OF[p.comp.kind](p.comp.value), a = ix.get(p.slot.a)!, b = ix.get(p.slot.b)!; M[a]![a]! += g; M[b]![b]! += g; M[a]![b]! -= g; M[b]![a]! -= g; }
  // la borne + du générateur est du côté b ; petite résistance interne pour qu'un court-circuit reste calculable
  piles.forEach((p, k) => { const a = ix.get(p.slot.a)!, b = ix.get(p.slot.b)!, r = n + k; M[r]![b] = 1; M[r]![a] = -1; M[r]![r] = 1e-9; M[r]![N] = p.comp.value; M[b]![r]! -= 1; M[a]![r]! += 1; });
  M[0]!.fill(0); M[0]![0] = 1;
  for (let c = 0; c < N; c++) {
    let best = c; for (let r = c + 1; r < N; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[best]![c]!)) best = r;
    if (Math.abs(M[best]![c]!) < 1e-18) return null;
    [M[c], M[best]] = [M[best]!, M[c]!];
    for (let r = 0; r < N; r++) { if (r === c) continue; const f = M[r]![c]! / M[c]![c]!; if (f) for (let k = c; k <= N; k++) M[r]![k]! -= f * M[c]![k]!; }
  }
  const x = M.map((row, i) => row[N]! / row[i]!), out = new Map<string, { u: number; i: number }>();
  for (const p of ps) { const u = x[ix.get(p.slot.a)!]! - x[ix.get(p.slot.b)!]!, k = piles.indexOf(p); out.set(p.slot.id, { u, i: k >= 0 ? x[n + k]! : u / R_OF[p.comp.kind](p.comp.value) }); }
  return out;
}
const placedOf = (s: CircuitT, got: Map<string, string>): Placed[] => s.slots.flatMap((slot): Placed[] => { if (slot.fixed) return [{ slot, comp: slot.fixed }]; const c = s.palette.find((p) => p.id === got.get(slot.id)); return c ? [{ slot, comp: c }] : []; });
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-3 * Math.max(1e-3, Math.abs(b));
export function checkCircuit(s: CircuitT, got: Map<string, string>): Two | null {
  const ps = placedOf(s, got), sol = solveCircuit(ps);
  if (!sol) return ["Ce montage ne se calcule pas : vérifie les branchements.", "This circuit cannot be worked out: check the connections."];
  const pile = ps.find((p) => p.comp.kind === "pile"), I = pile ? sol.get(pile.slot.id)!.i : 0;
  if (!pile) return ["Il manque un générateur : aucun courant ne circule.", "There is no battery: no current flows."];
  if (I > 1e4) return ["Court-circuit : les bornes du générateur sont reliées sans récepteur entre elles.", "Short circuit: the battery terminals are joined with nothing in between."];
  const lamps = ps.filter((p) => p.comp.kind === "lampe" || p.comp.kind === "moteur"), lit = (x: Map<string, { u: number; i: number }> | null, p: Placed) => Math.abs(x?.get(p.slot.id)?.i ?? 0) > 1e-4;
  for (const c of s.checks) {
    if (c.k === "lit" && !(lamps.length && lamps.every((p) => lit(sol, p)))) return lamps.length ? ["Une lampe reste éteinte : le circuit doit être fermé et chaque dipôle passant.", "A lamp stays off: the circuit must be closed and every component must conduct."] : ["Il n'y a aucune lampe dans ton montage.", "There is no lamp in your circuit."];
    if (c.k === "serial" || c.k === "indep") {
      if (lamps.length < 2) return ["Il faut deux lampes dans le montage.", "The circuit needs two lamps."];
      for (const out of lamps) { const rest = solveCircuit(ps.map((p) => (p === out ? { ...p, comp: { ...p.comp, kind: "ouvert" as const } } : p))), others = lamps.filter((p) => p !== out), on = others.every((p) => lit(rest, p)); if (on !== (c.k === "indep")) return c.k === "indep" ? ["Si on dévisse une lampe, l'autre s'éteint : elles sont en série.", "If you unscrew one lamp the other goes out: they are in series."] : ["Si on dévisse une lampe, l'autre brille encore : elles sont en dérivation.", "If you unscrew one lamp the other stays on: they are in parallel."]; }
    }
    if (c.k === "req" || c.k === "current") { const v = c.k === "req" ? pile.comp.value / I : I, unit = c.k === "req" ? "Ω" : "A"; if (!near(v, c.v)) return I < 1e-6 ? ["Aucun courant ne circule : le circuit est ouvert.", "No current flows: the circuit is open."] : [`Ton montage donne ${num(v, v < 10 ? 2 : 0, false)} ${unit}, pas ${num(c.v, digitsOf(c.v), false)} ${unit}.`, `Your circuit gives ${num(v, v < 10 ? 2 : 0, true)} ${unit}, not ${num(c.v, digitsOf(c.v), true)} ${unit}.`]; }
    if (c.k === "ampOf") {
      const m = ps.filter((p) => p.comp.kind === "amp"), i0 = Math.abs(sol.get(c.slot)?.i ?? 0);
      if (!m.length) return ["L'ampèremètre n'est pas branché.", "The ammeter is not connected."];
      if (m.some((p) => p.slot.a === s.slots.find((x) => x.id === c.slot)!.a && p.slot.b === s.slots.find((x) => x.id === c.slot)!.b)) return ["L'ampèremètre est en dérivation : il court-circuite le dipôle. Il se place en série.", "The ammeter is in parallel: it shorts the component. It goes in series."];
      if (i0 < 1e-6 || !m.some((p) => near(Math.abs(sol.get(p.slot.id)!.i), i0))) return ["L'ampèremètre ne mesure pas le courant de ce dipôle : il doit être en série avec lui.", "The ammeter does not read this component's current: it must be in series with it."];
    }
    if (c.k === "voltOf") {
      const m = ps.filter((p) => p.comp.kind === "volt"), d = sol.get(c.slot);
      if (!m.length) return ["Le voltmètre n'est pas branché.", "The voltmeter is not connected."];
      if (!d || Math.abs(d.i) < 1e-5) return ["Le voltmètre est en série : plus aucun courant ne passe. Il se branche en dérivation.", "The voltmeter is in series: no current flows any more. It goes in parallel."];
      if (!m.some((p) => near(Math.abs(sol.get(p.slot.id)!.u), Math.abs(d.u)))) return ["Le voltmètre n'est pas aux bornes du bon dipôle.", "The voltmeter is not across the right component."];
    }
  }
  return null;
}
const parsePairs = (raw: string) => new Map(raw.split(",").filter(Boolean).map((p) => { const [k, v] = p.split("="); return [k ?? "", v ?? ""] as const; }));
function gradeCircuit(s: CircuitT, raw: string): LabGrade {
  const got = parsePairs(raw), free = s.slots.filter((x) => !x.fixed);
  for (const [k, v] of got) if (!free.some((x) => x.id === k) || !s.palette.some((p) => p.id === v)) return { unreadable: ["Montage illisible.", "Unreadable circuit."] };
  if (s.palette.some((p) => [...got.values()].filter((v) => v === p.id).length > p.count)) return { unreadable: ["Tu as posé plus de composants que tu n'en as.", "You used more components than you have."] };
  if (free.some((x) => !got.get(x.id))) return { unreadable: ["Pose un composant dans chaque emplacement.", "Put a component in every slot."] };
  const name = (m: Map<string, string>) => free.map((x) => s.palette.find((p) => p.id === m.get(x.id))?.label ?? "–").join(" · "), given = name(got), expected = name(parsePairs(s.expected)), bad = checkCircuit(s, got);
  return bad ? { ok: false, score: 0, given, expected, fb: bad } : { ok: true, score: 1, given, expected };
}

// ───────── 9. équilibrer un levier ─────────

const Lever = z.object({
  type: z.literal("LEVER"), arm: z.int().min(3).max(8), given: z.array(z.object({ pos: z.int(), w: z.number().positive() })).min(1).max(4),
  /** Masses à accrocher, chacune une fois. */ chips: z.array(z.object({ id: z.string().regex(/^[a-z]$/), w: z.number().positive() })).min(1).max(5), unit: z.string().max(6), notch: z.string().max(20).default(""), readout: z.boolean().default(false), expected: z.string().max(60),
});
export const torque = (given: { pos: number; w: number }[], chips: { id: string; w: number }[], got: Map<string, string>) => given.reduce((t, g) => t + g.pos * g.w, 0) + chips.reduce((t, c) => t + (got.has(c.id) ? Number(got.get(c.id)) * c.w : 0), 0);
function gradeLever(s: z.infer<typeof Lever>, raw: string): LabGrade {
  const got = parsePairs(raw);
  for (const [k, v] of got) if (!s.chips.some((c) => c.id === k) || !Number.isInteger(Number(v)) || Number(v) === 0 || Math.abs(Number(v)) > s.arm) return { unreadable: ["Accroche les masses aux crans du levier.", "Hang the weights on the notches of the beam."] };
  if (s.chips.some((c) => !got.has(c.id))) return { unreadable: ["Accroche chaque masse à un cran.", "Hang every weight on a notch."] };
  const txt = (m: Map<string, string>) => s.chips.map((c) => `${c.w} ${s.unit} : ${String(m.get(c.id)).replace("-", "−")}`).join(" · "), given = txt(got), expected = txt(parsePairs(s.expected)), t = torque(s.given, s.chips, got);
  if (Math.abs(t) < 1e-9) return { ok: true, score: 1, given, expected: given };
  return { ok: false, score: 0, given, expected, fb: [`Le levier penche à ${t > 0 ? "droite" : "gauche"} : la somme « force × distance » est plus grande de ce côté.`, `The beam tips to the ${t > 0 ? "right" : "left"}: "force × distance" is larger on that side.`] };
}

// ───────── 10. former une image ─────────

const Optic = z.object({
  type: z.literal("OPTIC"), kind: z.enum(["conv", "div", "plane", "concave", "convex"]), /** Distance focale en carreaux. */ f: z.int().min(0).max(12), obj: z.object({ x: z.int(), h: z.int() }), xmin: z.int(), xmax: z.int(), hmax: z.int().min(2).max(8), rays: z.boolean().default(false), img: z.object({ x: z.int(), h: z.int() }), scale: z.string().max(60).default(""),
}).refine((s) => s.img.x >= s.xmin && s.img.x <= s.xmax && Math.abs(s.img.h) <= s.hmax && s.img.h !== 0, "image hors du banc");
function gradeOptic(s: z.infer<typeof Optic>, raw: string): LabGrade {
  const [x, h] = raw.split(";").map(Number);
  if (x === undefined || h === undefined || !Number.isInteger(x) || !Number.isInteger(h)) return { unreadable: ["Place la pointe de l'image.", "Place the tip of the image."] };
  const txt = (a: number, b: number) => `x = ${a}, h = ${b}`.replace(/-/g, "−"), given = txt(x, h), expected = txt(s.img.x, s.img.h);
  if (x === s.img.x && h === s.img.h) return { ok: true, score: 1, given, expected };
  const okx = x === s.img.x, fb: Two = okx && h === -s.img.h ? ["Bonne position, mais l'image est dans l'autre sens.", "Right position, but the image is the other way up."] : okx ? ["Bonne position, mais pas la bonne taille : utilise le grandissement.", "Right position, but the wrong size: use the magnification."]
    : (x > 0) !== (s.img.x > 0) ? ["L'image n'est pas de ce côté.", "The image is not on that side."] : ["L'image n'est pas à la bonne distance : suis le rayon qui passe par le centre.", "The image is not at the right distance: follow the ray through the centre."];
  return { ok: false, score: okx ? 0.5 : 0, given, expected, fb };
}

// ───────── 11. orienter un rayon ou une aiguille ─────────

const Angle = z.object({
  type: z.literal("ANGLE"), w: z.number(), h: z.number(), pic: Pic.default([]), cx: z.number(), cy: z.number(), r: z.number(), step: z.int().min(1).max(45), start: z.int().min(0).max(359), expected: z.int().min(0).max(359), tol: z.int().min(0).max(5).default(0),
  arm: z.enum(["ray", "compass", "bar"]).default("ray"), /** Direction de référence affichée (la normale…). */ ref: z.int().optional(), name: z.string().max(40).default(""), pit: z.array(z.object({ v: z.int(), why: z.string().max(220) })).max(4).default([]),
}).refine((s) => s.expected % s.step === 0 && s.start % s.step === 0 && s.start !== s.expected, "angle invalide");
const turn = (a: number, b: number) => { const d = (((a - b) % 360) + 360) % 360; return d > 180 ? 360 - d : d; };
function gradeAngle(s: z.infer<typeof Angle>, raw: string): LabGrade {
  const v = Number(raw);
  if (!raw || !Number.isInteger(v) || v < 0 || v >= 360) return { unreadable: ["Oriente la pièce.", "Turn the piece."] };
  const txt = (x: number) => `${s.ref === undefined ? x : turn(x, s.ref)}°`, given = txt(v), expected = txt(s.expected);
  if (turn(v, s.expected) <= s.tol) return { ok: true, score: 1, given, expected };
  const why = s.pit.find((p) => turn(p.v, v) <= s.tol)?.why, mirror = s.ref !== undefined && turn(v, s.ref) === turn(s.expected, s.ref);
  return { ok: false, score: 0, given, expected, fb: why ? [why, why] : mirror ? ["Bon angle, mais du mauvais côté.", "Right angle, but on the wrong side."] : ["L'orientation n'est pas la bonne.", "That is not the right direction."] };
}

// ───────── 12. façonner une onde ─────────

const Wave = z.object({
  type: z.literal("WAVE"), mode: z.enum(["sin", "loops"]), cols: z.int().min(4).max(24).default(12), rows: z.int().min(2).max(10).default(4), xUnit: z.string().max(50).default(""), yUnit: z.string().max(50).default(""),
  amp: z.int().min(0).default(0), per: z.int().min(0).default(0), shift: z.int().optional(), ref: z.object({ amp: z.int(), per: z.int(), shift: z.int() }).optional(),
  /** Ondes stationnaires : nombre de fuseaux, extrémités fixes ou libre au bout. */ ends: z.enum(["ff", "fo", "oo"]).default("ff"), loops: z.int().min(0).max(9).default(0),
}).refine((s) => (s.mode === "loops" ? s.loops >= 1 : s.amp >= 1 && s.amp <= s.rows && s.per >= 2 && s.per <= s.cols * 2), "onde invalide");
function gradeWave(s: z.infer<typeof Wave>, raw: string): LabGrade {
  const v = raw.split(";").map(Number);
  if (s.mode === "loops") {
    if (v.length !== 1 || !Number.isInteger(v[0]) || v[0]! < 1 || v[0]! > 9) return { unreadable: ["Règle le mode de vibration.", "Set the mode of vibration."] };
    return v[0] === s.loops ? { ok: true, score: 1, given: String(v[0]), expected: String(s.loops) } : { ok: false, score: 0, given: String(v[0]), expected: String(s.loops), fb: ["Le nombre de ventres n'est pas le bon.", "The number of antinodes is not right."] };
  }
  if (v.length !== (s.shift === undefined ? 2 : 3) || v.some((x) => !Number.isInteger(x))) return { unreadable: ["Règle la courbe.", "Set the curve."] };
  const [a, p, d] = v as [number, number, number?], okA = a === s.amp, okP = p === s.per, okS = s.shift === undefined || (((d! - s.shift) % s.per) + s.per) % s.per === 0, parts = s.shift === undefined ? 2 : 3, good = [okA, okP, ...(parts === 3 ? [okS] : [])].filter(Boolean).length;
  const txt = (x: number, y: number, e?: number): Two => [`amplitude ${x}, période ${y}${e === undefined ? "" : `, décalage ${e}`} (carreaux)`, `amplitude ${x}, period ${y}${e === undefined ? "" : `, shift ${e}`} (squares)`];
  const G = txt(a, p, s.shift === undefined ? undefined : d), E = txt(s.amp, s.per, s.shift), join = (t: Two) => t.join("\u0001");
  if (good === parts) return { ok: true, score: 1, given: join(G), expected: join(E) };
  return { ok: false, score: (good / parts) * 0.98, given: join(G), expected: join(E), fb: !okA ? ["L'amplitude se mesure du milieu au sommet, pas de bas en haut.", "Amplitude goes from the middle to the top, not from bottom to top."] : !okP ? ["La période est la longueur d'un motif complet : une bosse et un creux.", "The period is the length of one full pattern: a crest and a trough."] : ["Amplitude et période sont justes, mais la courbe est mal décalée.", "Amplitude and period are right, but the curve is shifted wrongly."] };
}

// ───────── 13. tracer une transition entre deux niveaux ─────────

const Levels = z.object({ type: z.literal("LEVELS"), levels: z.array(z.object({ label: z.string().max(40), y: z.number().min(0).max(1) })).min(2).max(7), unit: z.string().max(10).default(""), expected: z.string().regex(/^\d>\d$/), also: z.array(z.string().regex(/^\d>\d$/)).max(6).default([]) });
function gradeLevels(s: z.infer<typeof Levels>, raw: string): LabGrade {
  const m = /^(\d)>(\d)$/.exec(raw), n = s.levels.length;
  if (!m || Number(m[1]) >= n || Number(m[2]) >= n || m[1] === m[2]) return { unreadable: ["Choisis un niveau de départ, puis un niveau d'arrivée.", "Choose a starting level, then a final level."] };
  const txt = (t: string) => t.split(">").map((i) => s.levels[Number(i)]!.label).join(" → "), given = txt(raw), expected = txt(s.expected);
  if (raw === s.expected || s.also.includes(raw)) return { ok: true, score: 1, given, expected };
  return { ok: false, score: 0, given, expected, fb: raw === [...s.expected].reverse().join("") ? ["Les bons niveaux, mais la flèche est à l'envers.", "The right levels, but the arrow points the wrong way."] : ["Ce n'est pas la bonne transition : compare les écarts d'énergie.", "That is not the right transition: compare the energy gaps."] };
}

// ───────── 14. portes logiques ─────────

export const GATES = { AND: (a: boolean, b: boolean) => a && b, OR: (a: boolean, b: boolean) => a || b, NOT: (a: boolean, _b: boolean) => !a, NAND: (a: boolean, b: boolean) => !(a && b), NOR: (a: boolean, b: boolean) => !(a || b), XOR: (a: boolean, b: boolean) => a !== b } as const;
export type Gate = keyof typeof GATES;
const GateE = z.enum(["AND", "OR", "NOT", "NAND", "NOR", "XOR"]);
const Logic = z.object({ type: z.literal("LOGIC"), inputs: z.array(z.string()).min(1).max(3), /** Chaque porte lit deux signaux : une entrée, ou la sortie d'une porte précédente (« g1 »). */ net: z.array(z.object({ a: z.string(), b: z.string() })).min(1).max(3), palette: z.array(GateE).min(2).max(6), table: z.string().regex(/^[01]+$/), expected: z.string(), names: z.record(z.string(), z.string()).default({}) });
export function truth(inputs: string[], net: { a: string; b: string }[], gates: Gate[]): string {
  let out = "";
  for (let r = 0; r < 2 ** inputs.length; r++) {
    const v: Record<string, boolean> = Object.fromEntries(inputs.map((n, i) => [n, ((r >> (inputs.length - 1 - i)) & 1) === 1]));
    net.forEach((g, i) => { v[`g${i + 1}`] = GATES[gates[i]!](v[g.a]!, v[g.b]!); });
    out += v[`g${net.length}`] ? "1" : "0";
  }
  return out;
}
function gradeLogic(s: z.infer<typeof Logic>, raw: string): LabGrade {
  const g = raw.split(",").filter(Boolean);
  if (g.length !== s.net.length || g.some((x) => !(s.palette as string[]).includes(x))) return { unreadable: ["Choisis une porte dans chaque case.", "Choose a gate for every slot."] };
  const nm = (xs: string[]) => xs.map((x) => s.names[x] ?? x).join(" · "), t = truth(s.inputs, s.net, g as Gate[]), given = nm(g), expected = nm(s.expected.split(","));
  if (t === s.table) return { ok: true, score: 1, given, expected: given };
  const r = [...t].findIndex((c, i) => c !== s.table[i]), row = s.inputs.map((n, i) => `${n} = ${(r >> (s.inputs.length - 1 - i)) & 1}`).join(", ");
  return { ok: false, score: 0, given, expected, fb: [`Pour ${row}, ton circuit donne ${t[r]} au lieu de ${s.table[r]}.`, `For ${row}, your circuit gives ${t[r]} instead of ${s.table[r]}.`] };
}

// ───────── 15. enchaîner des coups : désintégrations, conversions, synthèse ─────────

const Moves = z.object({
  type: z.literal("MOVES"), kind: z.enum(["nuclide", "scale", "route"]), start: z.string().max(60), target: z.string().max(60), limit: z.int().min(1).max(12).default(8), readout: z.boolean().default(false),
  moves: z.array(z.object({ id: z.string().regex(/^[a-z]$/), label: z.string().max(70), /** nuclide : ΔA, ΔZ ; scale : exposant de 10 (da) et facteur (n/d). */ da: z.int().default(0), dz: z.int().default(0), n: z.int().default(1), d: z.int().default(1) })).min(2).max(8),
  from: z.object({ a: z.int(), z: z.int() }).optional(), to: z.object({ a: z.int(), z: z.int() }).optional(), /** scale : facteur total à atteindre. */ factor: z.object({ n: z.int(), d: z.int() }).optional(),
  /** route : « produit de départ|coup » → produit. */ edges: z.record(z.string(), z.string()).default({}), expected: z.string().max(40),
});
type MovesT = z.infer<typeof Moves>;
/** État atteint après chaque coup ; null dès qu'un coup est impossible. */
export function runMoves(s: MovesT, ids: string[]): { trail: string[]; stuck: string | null; done: boolean } {
  const mv = (id: string) => s.moves.find((m) => m.id === id)!, trail: string[] = [];
  if (s.kind === "nuclide") { let { a, z: q } = s.from!; for (const id of ids) { const m = mv(id); a += m.da; q += m.dz; trail.push(`${a},${q}`); if (a < 1 || q < 0) return { trail, stuck: m.label, done: false }; } return { trail, stuck: null, done: a === s.to!.a && q === s.to!.z }; }
  if (s.kind === "scale") { let n = 1n, d = 1n; for (const id of ids) { const m = mv(id); n *= BigInt(m.n); d *= BigInt(m.d); trail.push(`${n}/${d}`); } return { trail, stuck: null, done: n * BigInt(s.factor!.d) === d * BigInt(s.factor!.n) }; }
  let at = s.start; for (const id of ids) { const next = s.edges[`${at}|${id}`]; if (!next) return { trail, stuck: mv(id).label, done: false }; at = next; trail.push(at); } return { trail, stuck: null, done: at === s.target };
}
function gradeMoves(s: MovesT, raw: string): LabGrade {
  const ids = raw.split(",").filter(Boolean);
  if (!ids.length || ids.length > s.limit || ids.some((i) => !s.moves.some((m) => m.id === i))) return { unreadable: ["Joue au moins un coup.", "Play at least one move."] };
  const txt = (xs: string[]) => xs.map((i) => s.moves.find((m) => m.id === i)!.label).join(", "), given = txt(ids), expected = txt(s.expected.split(",")), r = runMoves(s, ids);
  if (r.done) return { ok: true, score: 1, given, expected: given };
  const last = r.trail.at(-1), [a, q] = (last ?? "").split(",");
  return { ok: false, score: 0, given, expected, fb: r.stuck ? [`« ${r.stuck} » ne marche pas à cette étape.`, `"${r.stuck}" does not work at this step.`] : s.kind === "nuclide" ? [`Tu arrives à A = ${a}, Z = ${q} ; il faut A = ${s.to!.a}, Z = ${s.to!.z}.`, `You end at A = ${a}, Z = ${q}; you need A = ${s.to!.a}, Z = ${s.to!.z}.`] : s.kind === "route" ? [`Tu arrives à : ${last}. Il faut arriver à : ${s.target}.`, `You end at: ${last}. You need: ${s.target}.`] : ["Le facteur total n'est pas le bon.", "The overall factor is not right."] };
}

// ───────── 16. mener une expérience, puis conclure ─────────

export const LAB_SKINS = ["burette", "ressort", "piston", "pendule", "circuit", "eau", "resonance", "chauffe", "photo", "plan", "echo", "courbe"] as const;
const Lab = z.object({
  type: z.literal("LAB"), skin: z.enum(LAB_SKINS), control: z.object({ label: z.string().max(60), unit: z.string().max(12), values: z.array(z.number()).min(3).max(61), digits: z.int().min(0).max(4) }),
  reads: z.array(z.object({ label: z.string().max(60), unit: z.string().max(12), values: z.array(z.number()).min(3).max(61), digits: z.int().min(0).max(4) })).max(3), /** Burette : cran où la couleur bascule, avec les deux couleurs. */ flip: z.object({ at: z.int(), before: z.string().max(9), after: z.string().max(9) }).optional(), answer: Dial,
}).refine((s) => s.reads.every((r) => r.values.length === s.control.values.length), "mesures incomplètes");

// ───────── 17. tableau périodique ─────────

export const ELEMENTS: readonly (readonly [sym: string, fr: string, en: string])[] = [["H", "hydrogène", "hydrogen"], ["He", "hélium", "helium"], ["Li", "lithium", "lithium"], ["Be", "béryllium", "beryllium"], ["B", "bore", "boron"], ["C", "carbone", "carbon"], ["N", "azote", "nitrogen"], ["O", "oxygène", "oxygen"], ["F", "fluor", "fluorine"], ["Ne", "néon", "neon"], ["Na", "sodium", "sodium"], ["Mg", "magnésium", "magnesium"], ["Al", "aluminium", "aluminium"], ["Si", "silicium", "silicon"], ["P", "phosphore", "phosphorus"], ["S", "soufre", "sulphur"], ["Cl", "chlore", "chlorine"], ["Ar", "argon", "argon"], ["K", "potassium", "potassium"], ["Ca", "calcium", "calcium"], ["Sc", "scandium", "scandium"], ["Ti", "titane", "titanium"], ["V", "vanadium", "vanadium"], ["Cr", "chrome", "chromium"], ["Mn", "manganèse", "manganese"], ["Fe", "fer", "iron"], ["Co", "cobalt", "cobalt"], ["Ni", "nickel", "nickel"], ["Cu", "cuivre", "copper"], ["Zn", "zinc", "zinc"], ["Ga", "gallium", "gallium"], ["Ge", "germanium", "germanium"], ["As", "arsenic", "arsenic"], ["Se", "sélénium", "selenium"], ["Br", "brome", "bromine"], ["Kr", "krypton", "krypton"]];
/** Colonne (1 à 18) et période d'un élément de Z ≤ 36. */
export function cellOf(Z: number): { col: number; row: number } {
  if (Z <= 2) return { col: Z === 1 ? 1 : 18, row: 1 };
  if (Z <= 10) return { col: Z <= 4 ? Z - 2 : Z + 8, row: 2 };
  if (Z <= 18) return { col: Z <= 12 ? Z - 10 : Z, row: 3 };
  return { col: Z - 18, row: 4 };
}
const PTable = z.object({ type: z.literal("PTABLE"), max: z.union([z.literal(20), z.literal(36)]), blind: z.boolean().default(false), expected: z.array(z.int().min(1).max(36)).min(1).max(12), many: z.boolean().default(false) }).refine((s) => s.expected.every((x) => x <= s.max) && (s.many || s.expected.length === 1), "case hors du tableau");
function gradePTable(s: z.infer<typeof PTable>, raw: string, en: boolean): LabGrade {
  const v = [...new Set(raw.split(",").filter(Boolean).map(Number))].sort((a, b) => a - b);
  if (!v.length || v.some((x) => !Number.isInteger(x) || x < 1 || x > s.max) || (!s.many && v.length !== 1)) return { unreadable: ["Touche une case du tableau.", "Tap a box of the table."] };
  const txt = (xs: number[]) => xs.map((x) => `${ELEMENTS[x - 1]![0]} (${ELEMENTS[x - 1]![en ? 2 : 1]})`).join(", "), want = [...s.expected].sort((a, b) => a - b), good = v.filter((x) => want.includes(x)).length, given = txt(v), expected = txt(want);
  if (good === want.length && v.length === good) return { ok: true, score: 1, given, expected };
  const g = cellOf(v[0]!), w = cellOf(want[0]!), fb: Two | undefined = s.many ? undefined : g.row === w.row ? ["Bonne ligne (période), mais pas la bonne colonne.", "Right row (period), but the wrong column."] : g.col === w.col ? ["Bonne colonne (famille), mais pas la bonne période.", "Right column (group), but the wrong period."] : undefined;
  return { ok: false, score: s.many ? Math.max(0, (good - (v.length - good)) / want.length) * 0.98 : fb ? 0.3 : 0, given, expected, ...(fb ? { fb } : {}) };
}

// ───────── 18. colorier des cases (vues d'un solide) ─────────

const Cells = z.object({ type: z.literal("CELLS"), cols: z.int().min(2).max(8), rows: z.int().min(2).max(8), pic: Pic.default([]), w: z.number().default(320), h: z.number().default(160), expected: z.string().regex(/^[01]+$/) }).refine((s) => s.expected.length === s.cols * s.rows && s.expected.includes("1"), "grille invalide");
function gradeCells(s: z.infer<typeof Cells>, raw: string): LabGrade {
  if (!/^[01]+$/.test(raw) || raw.length !== s.expected.length || !raw.includes("1")) return { unreadable: ["Colorie au moins une case.", "Colour at least one square."] };
  const wrong = [...raw].filter((c, i) => c !== s.expected[i]).length, n = (t: string): string => `${[...t].filter((c) => c === "1").length} ▪`;
  if (!wrong) return { ok: true, score: 1, given: n(raw), expected: n(s.expected) };
  return { ok: false, score: wrong === 1 ? 0.5 : 0, given: n(raw), expected: n(s.expected), fb: [`${wrong} case${wrong > 1 ? "s" : ""} à corriger.`, `${wrong} square${wrong > 1 ? "s" : ""} to fix.`] };
}

// ───────── ensemble ─────────

const ALL = [Place, Gauge, Vect, Plot, Balance, Count, Molecule, Circuit, Lever, Optic, Angle, Wave, Levels, Logic, Moves, Lab, PTable, Cells] as const;
export const LabSpec = z.union(ALL);
export type LabSpec = z.infer<typeof LabSpec>;
export type LabSpecIn = z.input<typeof LabSpec>;
export const LAB_TYPES = ["PLACE", "GAUGE", "VECT", "PLOT", "BALANCE", "COUNT", "MOLECULE", "CIRCUIT", "LEVER", "OPTIC", "ANGLE", "WAVE", "LEVELS", "LOGIC", "MOVES", "LAB", "PTABLE", "CELLS"] as const;
const TYPES = new Set<string>(LAB_TYPES);
export const isLab = (s: { type: string }): s is LabSpec => TYPES.has(s.type);

export function gradeLab(s: LabSpec, raw: string, en: boolean): LabGrade {
  switch (s.type) {
    case "PLACE": return gradePlace(s, raw);
    case "GAUGE": return gradeDials(s.gauges, raw, en);
    case "VECT": return gradeVect(s, raw, en);
    case "PLOT": return gradePlot(s, raw, en);
    case "BALANCE": return gradeBalance(s, raw);
    case "COUNT": return gradeCount(s, raw);
    case "MOLECULE": return gradeMolecule(s, raw);
    case "CIRCUIT": return gradeCircuit(s, raw);
    case "LEVER": return gradeLever(s, raw);
    case "OPTIC": return gradeOptic(s, raw);
    case "ANGLE": return gradeAngle(s, raw);
    case "WAVE": { const g = gradeWave(s, raw); if ("unreadable" in g) return g; const pick = (t: string) => t.split("\u0001")[en ? 1 : 0] ?? t; return { ...g, given: pick(g.given), expected: pick(g.expected) }; }
    case "LEVELS": return gradeLevels(s, raw);
    case "LOGIC": return gradeLogic(s, raw);
    case "MOVES": return gradeMoves(s, raw);
    case "LAB": return gradeDials([s.answer], raw, en);
    case "PTABLE": return gradePTable(s, raw, en);
    case "CELLS": return gradeCells(s, raw);
  }
}

/** Réponse parfaite, telle que le plateau l'enverrait. Pour les tests et l'exemple résolu, jamais pour le navigateur. */
export function idealLab(s: LabSpec): string {
  switch (s.type) {
    case "PLACE": return Object.entries(s.expected).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join(";");
    case "GAUGE": return s.gauges.map((g) => g.expected).join(";");
    case "VECT": return s.arrows.filter((a) => !a.fixed).map((a) => `${a.dx},${a.dy}`).join(";");
    case "PLOT": case "BALANCE": return s.expected.join(",");
    case "COUNT": return s.items.map((i) => i.expected).join(",");
    case "MOLECULE": return s.expected[0]!;
    case "CIRCUIT": case "LEVER": case "LEVELS": case "LOGIC": case "MOVES": case "CELLS": return s.expected;
    case "OPTIC": return `${s.img.x};${s.img.h}`;
    case "ANGLE": return String(s.expected);
    case "WAVE": return s.mode === "loops" ? String(s.loops) : [s.amp, s.per, ...(s.shift === undefined ? [] : [s.shift])].join(";");
    case "LAB": return String(s.answer.expected);
    case "PTABLE": return s.expected.join(",");
  }
}

// ───────── ce que voit le navigateur ─────────

type DialView = Omit<Dial, "expected" | "tol" | "pit"> & { digits: number };
const dialView = ({ expected: _e, tol: _t, pit: _p, ...g }: Dial): DialView => ({ ...g, digits: digitsOf(g.step, g.min) });
export type LabView =
  | ({ kind: "place" } & Pick<z.infer<typeof Place>, "w" | "h" | "pic" | "spots" | "chips" | "reuse">)
  | { kind: "gauge"; gauges: DialView[]; pic?: Shape[]; w: number; h: number }
  | { kind: "vect"; cols: number; rows: number; pic: Shape[]; scale: string; arrows: { label: string; x: number; y: number; dx: number; dy: number; fixed: boolean; tone: Tone }[] }
  | { kind: "plot"; xs: string[]; xTitle: string; yTitle: string; ymin: number; step: number; n: number; digits: number; fixed: (number | null)[]; join: "line" | "smooth" }
  | { kind: "balance"; left: Species[]; right: Species[]; goal: "atoms" | "charge"; max: number; readout: boolean; arrow: string }
  | { kind: "count"; style: "rings" | "boxes" | "list" | "nucleus"; centre: string; items: { label: string; min: number; max: number; fixed: number | null; color?: string }[] }
  | { kind: "molecule"; cols: number; rows: number; palette: string[]; implicitH: boolean; start: string }
  | { kind: "circuit"; w: number; h: number; wires: string[]; slots: CircuitT["slots"]; palette: CircuitT["palette"] }
  | { kind: "lever"; arm: number; given: { pos: number; w: number }[]; chips: { id: string; w: number }[]; unit: string; notch: string; readout: boolean }
  | { kind: "optic"; lens: "conv" | "div" | "plane" | "concave" | "convex"; f: number; obj: { x: number; h: number }; xmin: number; xmax: number; hmax: number; rays: boolean; scale: string }
  | { kind: "angle"; w: number; h: number; pic: Shape[]; cx: number; cy: number; r: number; step: number; start: number; arm: "ray" | "compass" | "bar"; ref?: number; name: string }
  | { kind: "wave"; mode: "sin" | "loops"; cols: number; rows: number; xUnit: string; yUnit: string; shift: boolean; ref?: { amp: number; per: number; shift: number }; ends: "ff" | "fo" | "oo" }
  | { kind: "levels"; levels: { label: string; y: number }[]; unit: string }
  | { kind: "logic"; inputs: string[]; net: { a: string; b: string }[]; palette: Gate[]; table: string; names: Record<string, string> }
  | { kind: "moves"; play: "nuclide" | "scale" | "route"; start: string; target: string; limit: number; readout: boolean; moves: { id: string; label: string; da: number; dz: number; n: number; d: number }[]; from?: { a: number; z: number }; to?: { a: number; z: number } }
  | { kind: "lab"; skin: (typeof LAB_SKINS)[number]; control: z.infer<typeof Lab>["control"]; reads: z.infer<typeof Lab>["reads"]; flip?: { at: number; before: string; after: string }; answer: DialView }
  | { kind: "ptable"; cells: { z: number; sym: string; col: number; row: number }[]; cols: number; many: boolean }
  | { kind: "cells"; cols: number; rows: number; pic: Shape[]; w: number; h: number };

export function labView(s: LabSpec): LabView {
  switch (s.type) {
    case "PLACE": return { kind: "place", w: s.w, h: s.h, pic: s.pic, spots: s.spots, chips: s.chips, reuse: s.reuse };
    case "GAUGE": return { kind: "gauge", gauges: s.gauges.map(dialView), ...(s.pic ? { pic: s.pic } : {}), w: s.w, h: s.h };
    case "VECT": return { kind: "vect", cols: s.cols, rows: s.rows, pic: s.pic, scale: s.scale, arrows: s.arrows.map(({ mode: _m, ...a }) => (a.fixed ? a : { ...a, dx: 0, dy: 0 })) };
    case "PLOT": return { kind: "plot", xs: s.xs, xTitle: s.xTitle, yTitle: s.yTitle, ymin: s.ymin, step: s.step, n: s.n, digits: digitsOf(s.step, s.ymin), fixed: s.expected.map((k, i) => (s.given[i] ? k : null)), join: s.join };
    case "BALANCE": return { kind: "balance", left: s.left, right: s.right, goal: s.goal, max: s.max, readout: s.readout, arrow: s.arrow };
    case "COUNT": return { kind: "count", style: s.style, centre: s.centre, items: s.items.map((i) => ({ label: i.label, min: i.min, max: i.max, fixed: i.given ? i.expected : null, ...(i.color ? { color: i.color } : {}) })) };
    case "MOLECULE": return { kind: "molecule", cols: s.cols, rows: s.rows, palette: s.palette, implicitH: s.implicitH, start: s.start };
    case "CIRCUIT": return { kind: "circuit", w: s.w, h: s.h, wires: s.wires, slots: s.slots, palette: s.palette };
    case "LEVER": return { kind: "lever", arm: s.arm, given: s.given, chips: s.chips, unit: s.unit, notch: s.notch, readout: s.readout };
    case "OPTIC": return { kind: "optic", lens: s.kind, f: s.f, obj: s.obj, xmin: s.xmin, xmax: s.xmax, hmax: s.hmax, rays: s.rays, scale: s.scale };
    case "ANGLE": return { kind: "angle", w: s.w, h: s.h, pic: s.pic, cx: s.cx, cy: s.cy, r: s.r, step: s.step, start: s.start, arm: s.arm, ...(s.ref === undefined ? {} : { ref: s.ref }), name: s.name };
    case "WAVE": return { kind: "wave", mode: s.mode, cols: s.cols, rows: s.rows, xUnit: s.xUnit, yUnit: s.yUnit, shift: s.shift !== undefined, ...(s.ref ? { ref: s.ref } : {}), ends: s.ends };
    case "LEVELS": return { kind: "levels", levels: s.levels, unit: s.unit };
    case "LOGIC": return { kind: "logic", inputs: s.inputs, net: s.net, palette: s.palette, table: s.table, names: s.names };
    case "MOVES": return { kind: "moves", play: s.kind, start: s.start, target: s.target, limit: s.limit, readout: s.readout, moves: s.moves, ...(s.from ? { from: s.from } : {}), ...(s.to ? { to: s.to } : {}) };
    case "LAB": return { kind: "lab", skin: s.skin, control: s.control, reads: s.reads, ...(s.flip ? { flip: s.flip } : {}), answer: dialView(s.answer) };
    case "PTABLE": return { kind: "ptable", many: s.many, cols: s.max === 20 ? 8 : 18, cells: ELEMENTS.slice(0, s.max).map((e, i) => { const c = cellOf(i + 1); return { z: i + 1, sym: s.blind ? "" : e[0], col: s.max === 20 && c.col > 2 ? c.col - 10 : c.col, row: c.row }; }) };
    case "CELLS": return { kind: "cells", cols: s.cols, rows: s.rows, pic: s.pic, w: s.w, h: s.h };
  }
}
