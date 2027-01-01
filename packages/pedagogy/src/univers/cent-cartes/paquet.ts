/**
 * Le paquet de cartes d'une partie. Rien n'est écrit ici : chaque carte vient d'un exercice
 * publié de la classe (ses paires, ses tris, ses ordres, ses frises) ou des cartes mémo de la
 * compétence. Une carte garde sa source, pour que la réponse compte dans la bonne leçon.
 */
import { askOf, cardText, gameCards, memoOf, tipText } from "../../arcade/memos";
import { baseOfKey } from "../../arcade/registry";
import { SKILL_NAMES } from "../../arcade/skills";
import { generate, localeOfGenerator, type GeneratorKey } from "../../generators";
import { Rng, type Difficulty } from "../../rng";
import { arenaSeed } from "../../tournament";

/** D'où vient une carte : un exercice, sa leçon, sa matière. */
export type Source = { generator: GeneratorKey; difficulty: Difficulty; exerciseId: string; exerciseVersion: number; skillId: string; chapterId: string; subject: string };
export type Ref = Source & { seed: number };
/** Une lecture et la seule carte qui lui répond. `ctx` : la phrase qui situe, quand la lecture seule est trop courte. */
export type Paire = { lu: string; carte: string; ctx: string | null };
/** Une feuille : ce qu'un exercice donne. Ses cartes ne se contredisent jamais entre elles. */
export type Feuille = {
  src: number; paires: Paire[];
  suite: { ask: string; items: string[] } | null;
  /** `un` : chaque zone est une notion, chaque étiquette un exemple de cette notion seulement. */
  tri: { ask: string; zones: string[]; items: { t: string; z: number }[] } | null;
  /** Maths : la notion, et des cartes de cette notion. */
  famille: { tete: string; membres: string[] } | null;
  retenir: string[];
};
export type Paquet = { refs: Ref[]; feuilles: Feuille[]; /** Il a fallu prendre des cartes hors du choix de départ. */ large: boolean };
export type Besoin = { paires?: number; suites?: number; tris?: number; familles?: number };

const COURT = 90, LU = 150;
const propre = (s: string) => s.replace(/\s+/g, " ").trim();
const ok = (s: string, n: number) => s.length > 0 && s.length <= n && !s.includes("\n");
/** Une table de cartes compare les mêmes textes des centaines de fois : chaque résultat est gardé. */
function garde<T>(f: (s: string) => T): (s: string) => T { const m = new Map<string, T>(); return (s) => { if (m.has(s)) return m.get(s)!; if (m.size > 20_000) m.clear(); const x = f(s); m.set(s, x); return x; }; }
/** Même texte, aux accents, aux majuscules et à la ponctuation près. */
export const plat = garde((s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}+−\-×÷=<>/√²³%]+/gu, " ").trim());
/** Valeur d'une carte qui n'est qu'un nombre : « 2,5 », « 3/4 », « −7 », « 1 200 ». */
export const valeur = garde((s: string): number | null => {
  const t = s.replace(/[\u00a0\u202f ](?=\d{3})/g, "").replace(/−/g, "-").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(",", ".").trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  const f = /^(-?\d+)\/(\d+)$/.exec(t); return f && Number(f[2]) ? Number(f[1]) / Number(f[2]) : null;
});

/** Ce qu'un exercice donne comme cartes ; null s'il ne s'y prête pas (un dessin à légender, un appareil à régler). */
export function feuilleDe(generator: GeneratorKey, seed: number, difficulty: Difficulty): Omit<Feuille, "src"> | null {
  const i = generate(generator, seed, difficulty), s = i.spec, en = localeOfGenerator(generator) === "en", dit = propre(i.statement), ask = propre(i.question);
  const retenir = i.hints.map(propre).filter((h) => h.length <= 220).slice(0, 2), vide = { paires: [], suite: null, tri: null, famille: null, retenir };
  const paires = (l: readonly (readonly [string, string])[], ctx: string | null): Paire[] | null => { const x = l.map(([a, b]) => ({ lu: propre(a), carte: propre(b), ctx })); return x.length > 1 && x.every((p) => ok(p.lu, LU) && ok(p.carte, COURT)) && new Set(x.map((p) => plat(p.lu))).size === x.length && new Set(x.map((p) => plat(p.carte))).size === x.length ? x : null; };
  const range = (zones: string[], items: { t: string; z: number }[]) => (zones.length >= 2 && items.length >= 4 && zones.every((z) => ok(z, 60)) && items.every((x) => ok(x.t, COURT)) && new Set(items.map((x) => plat(x.t))).size === items.length ? { ...vide, tri: { ask: dit, zones, items } } : null);
  if (i.figure) return null;
  if (s.type === "ORDER") { const nom = new Map(s.items.map((x) => [x.id, propre(x.label)])), items = s.expected.map((x) => nom.get(x)!); return items.every((x) => ok(x, COURT)) && new Set(items.map(plat)).size === items.length ? { ...vide, suite: { ask: dit.length + ask.length < 230 ? propre(`${dit} ${ask}`) : ask, items } } : null; }
  if (s.type === "MULTI_STEP" && (i.layout === "pairs" || i.layout === "memory")) { const p = paires(s.parts.flatMap((x) => (x.spec.type === "MULTIPLE_CHOICE" ? [[x.label, x.spec.options.find((o) => o.id === (x.spec as { correct: string }).correct)!.label] as const] : [])), ask.length < 120 ? ask : null); return p && { ...vide, paires: p }; }
  if (s.type === "MULTI_STEP" && i.layout === "sort") { const o = s.parts[0]!.spec; if (o.type !== "MULTIPLE_CHOICE") return null; const ids = o.options.map((x) => x.id); return range(o.options.map((x) => propre(x.label)), s.parts.map((p) => ({ t: propre(p.label), z: ids.indexOf((p.spec as { correct: string }).correct) }))); }
  if (s.type !== "PLACE" || s.text !== undefined || s.reuse) return null;
  const nom = new Map(s.chips.map((c) => [c.id, propre(c.label)]));
  // une frise : la solution dit chaque date et son événement, dans l'ordre du temps
  if (s.spots.every((p) => p.x === 98 && p.w === 256)) {
    const l = i.solution.map((x) => (en ? /^(.{1,24}?): (.+)\.$/ : /^(.{1,24}?) : (.+)\.$/).exec(x)); if (l.length < 4 || l.some((x) => !x)) return null;
    const p = paires(l.map((x) => [x![1]!, x![2]!] as const), en ? "Which event?" : "Quel événement ?"); return p && { ...vide, paires: p, suite: { ask: propre(`${dit.length <= 150 ? dit : ""} ${en ? "Put the events in order of time." : "Remets les événements dans l'ordre du temps."}`), items: p.map((x) => x.carte) } };
  }
  if (s.pic.length || s.spots.some((p) => !p.label)) return null;
  if (s.spots.every((p) => p.many)) return range(s.spots.map((p) => propre(p.label)), s.spots.flatMap((p, z) => (s.expected[p.id] ?? "").split(",").filter(Boolean).map((c) => ({ t: nom.get(c)!, z }))));
  if (s.spots.some((p) => p.many)) return null;
  const p = paires(s.spots.map((x) => [x.label, nom.get(s.expected[x.id] ?? "") ?? ""] as const), ask.length <= 110 ? ask : null); return p && { ...vide, paires: p };
}

/** Les cartes mémo de maths d'une compétence : toutes ses questions courtes, une seule bonne réponse chacune. */
export function feuillesMemo(generator: GeneratorKey, difficulty: Difficulty, r: Rng): Omit<Feuille, "src">[] {
  const base = baseOfKey(generator); if (!base) return [];
  const l = localeOfGenerator(generator), en = l === "en", ask = askOf(base, l), fond = memoOf(base, difficulty < 3), retenir = fond.tips.slice(0, 2).map((t) => tipText(t, l)), vide = { paires: [], suite: null, tri: null, famille: null, retenir };
  const toutes = gameCards(base, difficulty < 3).map((c) => cardText(c, l)).map(([a, b]): Paire => ({ lu: propre(a), carte: propre(b), ctx: ask })).filter((p) => ok(p.lu, LU) && ok(p.carte, COURT));
  const paires: Paire[] = []; for (const p of r.shuffle(toutes)) if (!paires.some((x) => heurte(x, p))) paires.push(p);
  const out: Omit<Feuille, "src">[] = []; if (paires.length > 2) out.push({ ...vide, paires, famille: { tete: SKILL_NAMES[base][en ? 1 : 0], membres: paires.map((p) => `${p.lu} → ${p.carte}`).filter((x) => x.length <= 64).slice(0, 4) } });
  // des réponses toutes différentes et chiffrées : de quoi ranger par valeur
  const chiffres = paires.flatMap((p) => { const v = valeur(p.carte); return v === null || p.lu.length > 60 ? [] : [{ t: p.lu, v }]; }).filter((x, i, a) => a.findIndex((y) => Math.abs(y.v - x.v) < 1e-9) === i).slice(0, 7);
  if (chiffres.length >= 4) out.push({ ...vide, suite: { ask: `${ask ? `${ask}${/[?.]$/.test(ask) ? " " : ". "}` : ""}${en ? "Find each answer, then sort the cards from the smallest answer to the largest." : "Trouve la réponse de chaque carte, puis range de la plus petite réponse à la plus grande."}`, items: chiffres.sort((a, b) => a.v - b.v).map((x) => x.t) } });
  // vrai ou faux : les réponses fausses tournent entre elles, aucune ne retombe sur la sienne
  const huit = paires.filter((p) => p.lu.length + p.carte.length <= 70).slice(0, 8), faux = Math.floor(huit.length / 2);
  if (huit.length >= 4) out.push({ ...vide, tri: { ask: ask ?? (en ? "Some cards have been mixed up." : "Certaines cartes ont été mélangées."), zones: en ? ["True", "False"] : ["Vrai", "Faux"], items: huit.map((p, i) => ({ t: `${p.lu} → ${i < faux ? huit[(i + 1) % faux]!.carte : p.carte}`, z: i < faux ? 1 : 0 })) } });
  return out;
}

/** Deux cartes qu'on ne pose jamais ensemble : même question, même réponse, ou réponses de même valeur. */
export function heurte(a: Paire, b: Paire): boolean {
  const la = plat(a.lu), lb = plat(b.lu), ca = plat(a.carte), cb = plat(b.carte); if (la === lb || ca === cb || la === cb || ca === lb) return true;
  const va = valeur(a.carte), vb = valeur(b.carte); return va !== null && vb !== null && Math.abs(va - vb) < 1e-9;
}
/** La même chose entre deux feuilles : là, une réponse contenue dans l'autre suffit à semer le doute. */
export const doute = (a: Paire, b: Paire) => { if (heurte(a, b)) return true; const [x, y] = [` ${plat(a.carte)} `, ` ${plat(b.carte)} `]; return (x.length > 5 && y.includes(x)) || (y.length > 5 && x.includes(y)); };

const VF = /^(vrai|faux|true|false|oui|non|yes|no)$/i;
/** Ce qu'un besoin compte : des lectures différentes, des suites, des tris, des familles à relier. */
const compte = (l: readonly Feuille[]) => ({ paires: new Set(l.flatMap((f) => f.paires.map((p) => `${plat(p.lu)}|${plat(p.carte)}`))).size, suites: l.filter((f) => f.suite).length, tris: l.filter((f) => f.tri).length, familles: familles(l).length });
export type Famille = { f: number; tete: string; membres: string[]; ask: string };
/** Une notion et au moins deux cartes qui n'appartiennent qu'à elle. */
export const familles = (l: readonly Feuille[]): Famille[] => l.flatMap((x, f): Famille[] => (x.famille && x.famille.membres.length >= 2 ? [{ f, tete: x.famille.tete, membres: x.famille.membres, ask: "" }] : x.tri && !x.tri.zones.some((z) => VF.test(z)) ? x.tri.zones.flatMap((z, k) => { const m = x.tri!.items.filter((i) => i.z === k).map((i) => i.t); return m.length >= 2 ? [{ f, tete: z, membres: m, ask: x.tri!.ask }] : []; }) : []));
const assez = (l: readonly Feuille[], b: Besoin) => { const c = compte(l); return (Object.keys(b) as (keyof Besoin)[]).every((k) => c[k] >= b[k]!); };

/**
 * Compose le paquet d'une partie. `cercles` : les exercices permis, du choix de l'élève (ses chapitres)
 * au plus large (toute sa classe). On n'élargit que si le premier cercle manque de cartes.
 */
export function faisPaquet(cercles: readonly (readonly Source[])[], besoin: Besoin, seed: number, difficulty: Difficulty): Paquet {
  const refs: Ref[] = [], feuilles: Feuille[] = [], vues = new Set<string>(); let large = false;
  const pose = (x: Source, graine: number) => {
    const memo = baseOfKey(x.generator), l = [...(memo && !vues.has(`m:${memo}`) ? feuillesMemo(x.generator, x.difficulty, new Rng(graine)) : []), ...[feuilleDe(x.generator, graine, x.difficulty)].flatMap((f) => (f ? [f] : []))];
    if (memo) vues.add(`m:${memo}`);
    const neuves = l.filter((f) => { const cle = JSON.stringify([f.paires, f.suite?.items, f.tri?.items]); return !vues.has(cle) && vues.add(cle); }); if (!neuves.length) return;
    refs.push({ ...x, seed: graine }); for (const f of neuves) feuilles.push({ ...f, src: refs.length - 1 });
  };
  for (const [k, cercle] of cercles.entries()) {
    if (assez(feuilles, besoin)) break;
    if (k && feuilles.length) large = true;
    const r = new Rng(arenaSeed(seed, "paquet", k));
    // matière après matière, leçon après leçon, d'abord à la difficulté choisie : aucune ne prend tout le paquet
    const piles = new Map<string, Map<string, Source[]>>();
    for (const x of r.shuffle(cercle).sort((a, b) => Math.abs(a.difficulty - difficulty) - Math.abs(b.difficulty - difficulty))) { const m = piles.get(x.subject) ?? new Map<string, Source[]>(); piles.set(x.subject, m); m.set(x.chapterId, [...(m.get(x.chapterId) ?? []), x]); }
    const tours = [...piles.values()].map((m) => [...m.values()]);
    for (let essai = 0, i = 0; essai < 700 && !assez(feuilles, besoin); i++) {
      if (!tours.length) break; let encore = false;
      for (const pile of tours) { const l = pile[i % pile.length]!, n = Math.floor(i / pile.length); if (n >= l.length * 3) continue; encore = true; essai++; pose(l[n % l.length]!, arenaSeed(seed, "feuille", k, l[n % l.length]!.exerciseId, l[n % l.length]!.difficulty, Math.floor(n / l.length))); if (assez(feuilles, besoin)) break; }
      if (!encore) break;
    }
  }
  return { refs, feuilles, large };
}

// ───────── tirer dans le paquet ─────────

/** Une carte sur la table, et d'où elle vient. */
export type Pose = Paire & { f: number };
/** Les langues mêlent mal deux feuilles : deux mots proches y répondent souvent à la même question. */
const LANGUES = new Set(["LANGUE_FRANCAISE", "ANGLAIS", "ENGLISH_LANGUAGE", "FRENCH", "LITERATURE_ENGLISH", "LITTERATURE"]);
/** Longueur d'une carte selon le nombre de cartes : tout doit se lire sur un petit téléphone. */
export const maxCar = (n: number) => (n <= 6 ? 80 : n <= 9 ? 56 : 42);
const loin = (p: Paquet, a: number, b: number) => { const x = p.refs[p.feuilles[a]!.src]!, y = p.refs[p.feuilles[b]!.src]!; return a === b ? 0 : x.subject !== y.subject ? 1 : x.chapterId !== y.chapterId ? (LANGUES.has(x.subject) ? 4 : 2) : 5; };

/**
 * Un plateau de `n` cartes où `k` lectures ont chacune une seule bonne carte. Les voisines viennent de la
 * même feuille, où l'exercice garantit qu'elles sont fausses, puis d'autres matières, puis d'autres leçons.
 * `deja` : lectures déjà posées dans la partie, qu'on évite tant qu'il en reste.
 */
export function tire(p: Paquet, r: Rng, n: number, k: number, o: { deja?: ReadonlySet<string>; max?: number; /** Cartes à ne jamais poser à côté. */ sauf?: readonly Pose[]; /** Lectures imposées : on ne tire que leurs voisines. */ cibles?: readonly Pose[]; /** Une matière à préférer pour les lectures. */ sujet?: string } = {}): Pose[] {
  const max = o.max ?? maxCar(n), toutes = p.feuilles.flatMap((x, f) => x.paires.map((q): Pose => ({ ...q, f }))), libres = toutes.filter((x) => !o.sauf?.some((y) => heurte(x, y) || (x.f !== y.f && doute(x, y))));
  const courtes = libres.filter((x) => x.carte.length <= max), base = courtes.length >= n ? courtes : [...libres].sort((a, b) => a.carte.length - b.carte.length).slice(0, Math.max(n * 2, courtes.length)), cle = (x: Pose) => plat(x.lu);
  let mieux: Pose[] = [];
  for (let essai = 0; essai < 6; essai++) {
    const voulues = o.sujet ? base.filter((x) => p.refs[p.feuilles[x.f]!.src]!.subject === o.sujet) : [], choix = voulues.length >= k ? voulues : base;
    const neuf = choix.filter((x) => !o.deja?.has(cle(x))), vivier = neuf.length >= k ? neuf : choix; if (!vivier.length) return mieux;
    // les lectures, en variant les matières
    const out: Pose[] = [...(o.cibles ?? [])], va = (x: Pose) => out.every((y) => !heurte(x, y) && (x.f === y.f || !doute(x, y))), sujet = (x: Pose) => p.refs[p.feuilles[x.f]!.src]!.subject, mats = r.shuffle([...new Set(vivier.map(sujet))]);
    for (let i = 0; !o.cibles && out.length < k && i < 60; i++) { const l = vivier.filter((x) => sujet(x) === mats[i % mats.length] && !out.includes(x) && va(x)); if (l.length) out.push(r.pick(l)); }
    if (!out.length) continue;
    const reste = r.shuffle(base.filter((x) => !out.includes(x))).map((x) => ({ x, d: Math.min(...out.map((y) => loin(p, x.f, y.f))) })).sort((a, b) => a.d - b.d);
    // au moins un tiers de voisines d'ailleurs quand il y en a : sinon une seule leçon remplit la table
    const proches = reste.filter((y) => y.d === 0), autres = reste.filter((y) => y.d > 0), file = [...proches.slice(0, Math.ceil((n - k) * 0.7)), ...autres.filter((y) => y.d <= 2), ...proches.slice(Math.ceil((n - k) * 0.7)), ...autres.filter((y) => y.d > 2)];
    for (const { x } of file) if (out.length < n && va(x)) out.push(x);
    if (out.length > mieux.length || (out.length === mieux.length && mieux.length < k)) mieux = out;
    if (mieux.length >= n) break;
  }
  return mieux;
}
export const clePose = (x: Pick<Paire, "lu">) => plat(x.lu);
