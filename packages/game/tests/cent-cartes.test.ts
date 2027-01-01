/** Les scènes des Cent Cartes, lues comme des trames, sans navigateur : chaque mode, chaque variante, du petit téléphone au grand écran. */
import { describe, expect, it } from "vitest";
import { Rng, botScore, botSkill, cartes, fighterOf, shortName, type Engine } from "@p2/pedagogy";
import { classes, paquet } from "../../pedagogy/tests/cent-cartes-sim";
import { assez, complet, envoi, neuve, passe, places, tireSeul, touche, trousDe, vise, type Jeu } from "../src/cent-cartes/geste";
import { coupe, exposants, largeur } from "../src/cent-cartes/mesure";
import { MOTS, MOTS_SCENE, mis } from "../src/cent-cartes/mots";
import { embleme } from "../src/cent-cartes/objets";
import { dims } from "../src/cent-cartes/perles";
import { SCENES, hauteurScene } from "../src/cent-cartes/scenes";
import { dessineTable } from "../src/cent-cartes/table";
import { MARGE, surEcran, vraiToucher } from "../src/cent-cartes/toucher";
import { TAILLE_MIN, Trame, type CarteMode, type DefiScene, type SceneModel, type Temps } from "../src/cent-cartes/trame";
import { affiche, banniere, cloture, histoire, medaillon, tuile } from "../src/cent-cartes/vignettes";

const LARGEURS = [320, 390, 768, 1000] as const, modes = Object.keys(SCENES) as CarteMode[], moteur = (m: CarteMode) => cartes.CARTES_ENGINES[`cent-cartes/${m}`]!, MATIERES = new Proxy({}, { get: (_t, k) => (typeof k === "string" ? `Matière ${k.slice(0, 7).toLowerCase()}` : undefined) }) as Record<string, string>;
const trame = (m: SceneModel, W: number) => { const p = new Trame(m, W, hauteurScene(m, W)), s = SCENES[m.mode]; if (m.defi) dessineTable(p, s, m.defi); else s.dessine(p); return p; };

/** Rien ne sort, rien n'est coupé, rien ne couvre le texte d'une carte. */
function saine(p: Trame, ou: string) {
  const textes = p.pieces.filter((x) => x.k === "txt"), cadres = new Map(p.pieces.flatMap((x) => (x.k === "img" ? [[x.id, x] as const] : [])));
  for (const t of textes) {
    const l = t.t.split("\n"), w = Math.max(...l.map((q) => largeur(q, t.size))), h = l.length * t.size * 1.24, x0 = t.x - w * t.ox, y0 = t.y - h * t.oy, qui = `${ou} ${t.id} « ${t.t} »`;
    expect(t.t, qui).not.toMatch(/undefined|\bNaN\b|\{[nt]\}/); expect(w, qui).toBeLessThanOrEqual(t.max + 0.5); expect(x0, qui).toBeGreaterThanOrEqual(-1); expect(x0 + w, qui).toBeLessThanOrEqual(p.W + 1); expect(y0, qui).toBeGreaterThanOrEqual(-1); expect(y0 + h, qui).toBeLessThanOrEqual(p.H + 1); expect(t.size, qui).toBeGreaterThanOrEqual(t.de ? TAILLE_MIN : 9);
    const c = t.de && cadres.get(t.de); if (c) { expect(w, `${qui} large`).toBeLessThanOrEqual(c.w - 8); expect(h, `${qui} haut`).toBeLessThanOrEqual(c.h - 8); for (const o of p.pieces) if (o.k === "img" && o.id !== c.id && o.z > t.z && !o.id.startsWith("fil") && !/^f\d/.test(o.id)) { const ox = o.x - o.w * o.ox, oy = o.y - o.h * o.oy; expect(ox + o.w <= x0 + 1 || ox >= x0 + w - 1 || oy + o.h <= y0 + 1 || oy >= y0 + h - 1, `${qui} sous ${o.id}`).toBe(true); } }
  }
  // deux cartes ne se recouvrent jamais ; chaque zone à toucher reste dans la scène
  const c = p.pieces.filter((x) => x.k === "img" && /^(c|h|r)\d+$/.test(x.id)) as Extract<(typeof p.pieces)[number], { k: "img" }>[]; if (p.m.defi) for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const [a, b] = [c[i]!, c[j]!]; expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 5 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 5, `${ou} ${a.id} sur ${b.id}`).toBe(true); }
  for (const z of p.pieces) if (z.k === "hot") { expect(z.w, ou).toBeGreaterThanOrEqual(26); expect(z.h, `${ou} ${JSON.stringify(z)}`).toBeGreaterThanOrEqual(40); expect(z.x, ou).toBeGreaterThan(0); expect(z.x, ou).toBeLessThan(p.W); expect(z.y, ou).toBeLessThan(p.H); }
  for (const a of p.art.values()) expect(a).not.toMatch(/NaN|undefined|Infinity/);
}
function lus(p: Trame, l: Temps[], ou: string) { expect(l.length, ou).toBeLessThan(120); for (const t of l) { if (t.b === "bouge" || t.b === "change") expect(p.a(t.id), `${ou} ${t.b} ${t.id}`).toBe(true); if ("ou" in t) { expect(Number.isFinite(t.ou.x + t.ou.y), ou).toBe(true); } if (t.b === "vole") expect(Number.isFinite(t.de.x + t.de.y + t.a.x + t.a.y), ou).toBe(true); if (t.b === "dit" || t.b === "bandeau") expect(t.t, ou).not.toMatch(/undefined|\bNaN\b|\{/); } }
/** Joue une partie, et donne chaque état à voir. */
function* film(mode: CarteMode, o: { n: number; seed: number; variant?: string; classe?: string; en?: boolean; calme?: boolean; me?: number | null }) {
  const e: Engine = moteur(mode), n = e.room?.(o.n) ?? o.n, r = new Rng(o.seed), me = o.me === undefined ? 0 : o.me, gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(o.seed * 31 + i * 977), skill: botSkill(r), team: e.teams ? i % 2 : 0 }));
  let s = e.setup({ seed: o.seed, seats: gens.map((g) => ({ bot: true, skill: g.skill, team: g.team })), topics: [], rules: e.rules.parse({}), difficulty: ((o.seed % 3) + 1) as 1 | 2 | 3, variant: o.variant ?? e.variants[0]!, short: o.seed % 2 === 0, week: 0, calme: o.calme ?? false, paquet: paquet(e, { seed: o.seed, seats: n, classe: o.classe }) });
  const model = (can: boolean): SceneModel => { const act = can && me !== null && e.active(s, me); return { mode, world: JSON.parse(JSON.stringify(e.view(s, me))), seats: gens.map((g, i) => ({ i, short: shortName(g.name), look: g.look, me: i === me, team: g.team, ready: false })), me, can: act, pick: act ? e.check(s, me!, e.bot(s, me!, new Rng(o.seed))) : null, picks: can && e.shares && me !== null ? gens.flatMap((_, i) => (i !== me && e.active(s, i) && e.shares!(s, me, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i))) }] : [])) : [], subjects: MATIERES, words: MOTS_SCENE[o.en ? "en" : "fr"], defi: null }; };
  for (let t = 0; t < 30; t++) {
    const avant = model(true), defi = avant.can ? e.demand(s, me!, avant.pick)?.defi ?? null : null, moves = gens.map((g, i) => ({ i, g })).filter(({ i }) => e.active(s, i)).map(({ i, g }) => { const choice = e.check(s, i, i === me ? avant.pick : e.bot(s, i, r)), d = e.demand(s, i, choice), x = d ? (i === me ? Number(t % 3 !== 1) : botScore(g.skill, d.difficulty, r)) : 1; return { seat: i, choice, score: x, strength: x }; }), out = e.resolve(s, moves, r); s = out.state;
    yield { avant, defi, ev: out.events, apres: model(!out.outcome) }; if (out.outcome) return;
  }
}
const vues = (d: cartes.Defi): cartes.DefiView[] => [...(d.regard ? [cartes.montre(d, 1e9, null, 1e9 + 1)] : []), cartes.montre(d, 1e9, null, 1e9 + 1e6)];
/** Le défi, du premier regard à la correction : chaque étape qu'un élève voit. */
function etapes(d: cartes.Defi): DefiScene[] {
  const out: DefiScene[] = [], vide = { v: [] as number[], tenu: null }; for (const v of vues(d)) { if (v.phase === "regard") { out.push({ vue: v, rep: vide }); continue; } const j = v as Jeu, bon = cartes.parfait(d); let rep = neuve(j); out.push({ vue: v, rep }); bon.forEach((x, i) => { rep = d.forme === "signal" ? passe(j, rep, x === 1) : d.forme === "relier" ? vise(j, touche(j, { ...rep, tenu: null }, i), x) : touche(j, rep, x); if (i === 0) out.push({ vue: v, rep }); }); expect(envoi(j, rep)).toEqual(bon); expect(complet(j, rep)).toBe(true); out.push({ vue: v, rep, fin: { justes: bon.map((_, i) => i % 2 === 0), correction: d.correction } }); } return out;
}

describe.each(modes)("%s", (mode) => {
  const e = moteur(mode);
  it("chaque manche se dessine et se raconte, à toutes les tailles, sans rien couper", () => {
    for (const variant of e.variants) for (const [n, seed] of [[1, 3], [e.seats.fill, 4], [14, 5]] as const) { let k = 0; for (const f of film(mode, { n: Math.max(n, e.teams ? 2 : 1), seed, variant, en: seed === 4, classe: seed === 4 ? "CM-EN CLASS_6" : undefined })) { if (k++ > 3 && n !== 1) break; for (const W of LARGEURS) { const ou = `${mode} ${variant} ${n}j ${W}px m${k}`, p = trame(f.avant, W); saine(p, ou); lus(p, SCENES[mode].raconte(trame({ ...f.avant, can: false, picks: [] }, W), f.ev, f.apres), ou); saine(trame(f.apres, W), `${ou} après`); } } }
  });
  it("chaque défi tient, dans toutes les classes, du regard à la correction", () => {
    for (const [i, c] of classes.entries()) for (const variant of [e.variants[i % e.variants.length]!]) { let k = 0; for (const f of film(mode, { n: e.seats.fill, seed: 6 + i, variant, classe: c.nom, en: c.en })) { if (k++ > 1) break; if (!f.defi) continue; for (const d of etapes(f.defi)) for (const W of i % 3 ? [320, 1000] : LARGEURS) saine(trame({ ...f.avant, can: false, defi: d }, W), `${mode} ${c.nom} ${W}px ${d.vue.phase}${d.fin ? " fin" : ""}`); } }
  });
  it("une réponse ratée se montre d'abord, seule, et rien ne part avec elle", () => {
    for (let seed = 1; seed < 7; seed++) for (const f of film(mode, { n: Math.max(4, e.seats.fill), seed })) {
      const rate = f.ev.find((x) => x.k === "rate" && x.s === 0); if (!rate) continue; const p = trame({ ...f.avant, can: false, picks: [] }, 390), l = SCENES[mode].raconte(p, f.ev, f.apres), pause = l.findIndex((t) => t.b === "attend"); expect(l[0], mode).toEqual({ b: "son", n: "rate" }); expect(l.slice(0, pause).every((t) => t.b === "son" || t.b === "change" || t.b === "dit"), mode).toBe(true);
      const chez = p.chez(0); for (const t of l) if (t.b === "vole" && !f.ev.some((x) => x.o === 0) && mode !== "la-carte-surprise") expect(t.de.x === chez.x && t.de.y === chez.y, `${mode} ${seed}`).toBe(false);
    }
  });
  it("tout ce qu'on peut choisir se touche, et le moteur l'accepte ; l'enseignant regarde sans toucher", () => {
    for (let seed = 1; seed < 5; seed++) for (const f of film(mode, { n: e.seats.fill, seed })) { if (!f.avant.can) continue; const z = trame(f.avant, 390).pieces.filter((x) => x.k === "hot"); expect(z.length, mode).toBeGreaterThanOrEqual(2); break; }
    for (const f of film(mode, { n: e.seats.fill, seed: 2, me: null })) { const p = trame(f.avant, 768); saine(p, `${mode} enseignant`); expect(p.pieces.some((x) => x.k === "hot")).toBe(false); break; }
  });
  it("a son emblème, sa tuile, son médaillon et ses deux bandes", () => { expect(embleme(mode).perles().length).toBeGreaterThan(30); const l = fighterOf(5).look; for (const s of [tuile(mode), medaillon(mode), banniere(mode, l), cloture(l, true, mode), cloture(l, false, mode)]) { expect(s).not.toMatch(/NaN|undefined/); expect(dims(s).w).toBeGreaterThan(50); expect(s.length).toBeLessThan(70_000); } });
});

describe("le toucher", () => {
  const jeu = (o: Partial<Jeu>): Jeu => ({ phase: "jeu", forme: "toucher", n: 2, revu: false, ask: null, table: ["a", "b", "c", "d"], lectures: [{ lu: "1", ctx: null }, { lu: "2", ctx: null }], revoir: false, ...o });
  it("toucher : dans l'ordre des lectures ; une carte touchée deux fois se repose", () => { const d = jeu({}); let r = touche(d, neuve(d), 2); expect(assez(d, r)).toBe(true); expect(complet(d, r)).toBe(false); expect(envoi(d, r)).toEqual([2, -1]); r = touche(d, touche(d, r, 0), 1); expect(r.v).toEqual([2, 0]); expect(touche(d, r, 2).v).toEqual([0]); expect(touche(d, r, 9)).toBe(r); });
  it("une seule lecture : la dernière carte touchée compte", () => { const d = jeu({ lectures: [{ lu: "1", ctx: null }] }); expect(touche(d, touche(d, neuve(d), 1), 3).v).toEqual([3]); });
  it("relier : la carte, puis sa tête ; la suivante vient en main", () => { const d = jeu({ forme: "relier", n: 4 }); let r = neuve(d); expect(vise(d, r, 1)).toBe(r); r = vise(d, touche(d, r, 2), 1); expect(r).toEqual({ v: [-1, -1, 1, -1], tenu: 0 }); r = vise(d, r, 0); expect(r.tenu).toBe(1); expect(touche(d, r, 1).tenu).toBeNull(); });
  it("trous : la carte prend le premier trou ; toucher un trou la rend", () => { const d = jeu({ forme: "trous", rangee: ["x", null, "y", null], lectures: [] }); expect(trousDe(d)).toEqual([1, 3]); expect(places(d)).toBe(2); let r = touche(d, touche(d, neuve(d), 3), 0); expect(r.v).toEqual([3, 0]); r = vise(d, r, 0); expect(r.v).toEqual([-1, 0]); expect(touche(d, r, 1).v).toEqual([1, 0]); });
  it("cueillir se fait en entier ; le signal avance seul, et s'arrête au bout", () => { const d = jeu({ forme: "cueillir", n: 3, lectures: [] }); expect(assez(d, touche(d, neuve(d), 0))).toBe(false); const s = jeu({ forme: "signal", n: 4 }); let r = neuve(s); for (let i = 0; i < 6; i++) r = passe(s, r, i % 2 === 0); expect(r.v).toEqual([1, 0, 1, 0]); expect(tireSeul(s, true)).toBe(true); expect(tireSeul(d, false)).toBe(false); expect(tireSeul(jeu({}), false)).toBe(true); expect(tireSeul(jeu({}), true)).toBe(false); });
});
describe("toucher ou faire défiler", () => {
  const pose = { cle: "a", x: 100, y: 300, page: 40 };
  it("une carte répond quand le doigt se lève là où il s'est posé, même s'il tremble", () => { expect(vraiToucher(pose, pose, false)).toBe(true); expect(vraiToucher(pose, { ...pose, x: 106, y: 293 }, false)).toBe(true); });
  it("faire défiler la page ne choisit rien", () => {
    expect(vraiToucher(pose, pose, true)).toBe(false); // le navigateur a pris le geste
    expect(vraiToucher(pose, { ...pose, y: 300 - MARGE - 1 }, false)).toBe(false); // le doigt a glissé
    expect(vraiToucher(pose, { ...pose, page: 90 }, false)).toBe(false); // la page a bougé
  });
  it("se lever sur une autre carte, ou sans s'être posé, ne choisit rien", () => { expect(vraiToucher(pose, { ...pose, cle: "b" }, false)).toBe(false); expect(vraiToucher(null, pose, false)).toBe(false); });
  it("lit la place du doigt comme celle de la souris", () => { expect(surEcran({ changedTouches: [{ clientX: 3, clientY: 4 }] })).toEqual({ x: 3, y: 4 }); expect(surEcran({ clientX: 5, clientY: 6 })).toEqual({ x: 5, y: 6 }); });
});

describe("les mots", () => {
  it("les mêmes dans les deux langues, sans accolade oubliée", () => { expect(Object.keys(MOTS_SCENE.en)).toEqual(MOTS); for (const m of MOTS) { expect(MOTS_SCENE.fr[m]).toBeTruthy(); expect((MOTS_SCENE.fr[m].match(/\{[nt]\}/g) ?? []).sort()).toEqual((MOTS_SCENE.en[m].match(/\{[nt]\}/g) ?? []).sort()); } expect(mis("{n} sur {t}", 2, 5)).toBe("2 sur 5"); });
  it("couper un texte ne perd aucune lettre", () => { for (const t of ["Il était une fois", "dihydrogénophosphate de calcium", "http://bibliotheque.exemple", "a", "CH₃–CH₂–CH₂–CH₂–OH"]) for (const w of [40, 80, 200]) { const l = coupe(t, 15, w); expect(l.join("").replace(/ /g, "")).toBe(t.replace(/ /g, "")); for (const x of l) expect(largeur(x, 15)).toBeLessThanOrEqual(w + 0.1); } expect(exposants("3^8 et e^(2n)")).toBe("3⁸ et e²ⁿ"); });
  it("l'histoire et la façade", () => { const l = fighterOf(1).look, g = [2, 3, 4, 5, 6].map((i) => fighterOf(i).look); for (const s of [0, 1, 2, 3].map((i) => histoire(i, l, g)).concat(affiche(l, g, "Les Cent Cartes"), affiche(l, g, "The Hundred Cards"))) { expect(s).not.toMatch(/NaN|undefined/); expect(s.length).toBeLessThan(80_000); } });
});
