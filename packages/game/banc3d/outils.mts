/** Ce que les scripts du banc partagent : une page de papier, un univers, une partie jouée par son vrai moteur. */
import { readFileSync, writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, holdBack, shortName, type Topic } from "@p2/pedagogy";
import { lire, type Pieces } from "../src/trois-d/lire";
import type { Catalogue } from "../src/trois-d/monte";
import { REGLAGES, type Niveau } from "../src/trois-d/qualite";
import { Rendu } from "../src/trois-d/rendu";
import type { Modele, SceneVolume } from "../src/trois-d/scene";
import type { Annonce, Fait, Place } from "../src/trois-d/types";
import { FAITS } from "./faits";
import { canvas, png, stats } from "./gl.mjs";
const G = globalThis as unknown as Record<string, unknown>; G.document ??= { createElementNS: () => ({ style: {} }), createElement: () => ({ style: {}, getContext: () => null }) }; G.devicePixelRatio = Number(process.env.DPR ?? 1);
export const E = process.env, taille = (x: string) => x.split("x").map(Number) as [number, number];
/** Dossier de l'univers dans le code (`src/<dossier>-3d`) et nom de l'univers dans les moteurs. À compléter par chaque univers. */
export const UNIVERS: Record<string, { code: string }> = { furtive: { code: "classe-furtive" }, royaume: { code: "royaume-des-regles" } };
export const catalogue = async (u: string) => ((await import(`../src/${u}-3d/index.ts`)) as { CATALOGUE: Catalogue<Modele> }).CATALOGUE;
export const fichier = (u: string, f: string) => new URL(`../../../apps/web/public/univers-3d/${u}/${f}`, import.meta.url);
export const ouvre = (f: URL | string): Promise<Pieces> => { const b = readFileSync(f); return lire(new Uint8Array(b).buffer); };
const sujets: Record<string, string> = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" };
export const THEMES: Topic[] = Object.keys(sujets).flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["ranger", "ordonner", "regler", "calculer", "construire"] })));
export type Regles = { N?: number; graine?: number; variante?: string; semaine?: number; court?: boolean };
/** Des affirmations pour les modes qui en demandent : assez de chacune pour toute une partie. */
const PAIRES: [string, string, [string, string][]][] = [["MATH", "Quelle égalité donne ce nombre ?", [["7 × 8", "56"], ["9 × 6", "54"], ["12 × 4", "48"], ["6 × 7", "42"], ["8 × 9", "72"]]], ["HISTORY", "Quel événement à cette date ?", [["Indépendance du Cameroun", "1960"], ["Réunification du Cameroun", "1961"], ["Fin de la Première Guerre mondiale", "1918"], ["Début de la Révolution française", "1789"], ["Prise de Constantinople", "1453"]]], ["SCIENCE", "Quel organe fait ce travail ?", [["Le cœur", "Il pousse le sang dans tout le corps"], ["Les poumons", "Ils font passer l'oxygène dans le sang"], ["Les reins", "Ils filtrent le sang"], ["L'estomac", "Il commence à digérer les aliments"], ["Le foie", "Il fabrique la bile"]]]];
export const FAITS = PAIRES.flatMap(([subject, ask, l]) => l.map(([left, right], i) => ({ subject, topic: "Chapitre 1", ask, left, right, wrong: l.filter((_, k) => k !== i).slice(0, 3).map((x) => x[1]), others: l.filter((_, k) => k !== i).slice(0, 3).map((x) => x[0]) })));
/** Une partie du vrai moteur : soi au siège 0, des guerriers de l'arène ailleurs. */
export function partie(code: string, mode: string, o: Regles = {}) {
  const e = engineOf(code, mode)!; if (!e) throw new Error(`Pas de moteur pour ${code}/${mode}`); const graine = o.graine ?? 7, r = new Rng(graine), n = o.N ?? e.seats.fill, gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(graine * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed: graine, seats: gens.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics: THEMES, rules: e.rules.parse({}), difficulty: 1, variant: o.variante ?? e.variants[0]!, short: !!o.court, week: o.semaine ?? 1, facts: FAITS } as never); const moi = Number(E.MOI ?? 0);
  let s = e.setup({ seed: graine, seats: gens.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics: THEMES, facts: FAITS, rules: e.rules.parse({}), difficulty: 1, variant: o.variante ?? e.variants[0]!, short: !!o.court, week: o.semaine ?? 1 } as never); const moi = Number(E.MOI ?? 0);
  const modele = (can: boolean, pick: unknown = null) => ({ mode, world: JSON.parse(JSON.stringify(e.view(s, moi))), seats: gens.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === moi, team: p.team, ready: false })), me: moi, can: can && e.active(s, moi), pick, picks: [], subjects: sujets, words: { you: "Toi", unknown: "?", exit: "Sortie", miss: "Raté", held: "Rien n'avance", more: {} } }) as unknown as Modele;
  /** Une manche. `force` : ma réussite, sinon celle d'un guerrier ordinaire. `choix` : mon choix. */
  const manche = (force?: number, choix?: unknown, tous?: number) => { const moves = gens.flatMap((p, i) => { if (!e.active(s, i)) return []; const choice = e.check(s, i, i === moi && choix !== undefined ? choix : e.bot(s, i, r)), d = e.demand(s, i, choice), score = i === moi && force !== undefined ? force : tous !== undefined ? tous : d ? botScore(p.skill, d.difficulty, r) : 1; return [{ seat: i, choice, score, strength: score }]; }), k = E.LIBRE ? { moves, events: [] } : holdBack(e, s, moves, gens.map((p, i) => ({ student: i === moi, real: i === moi, team: p.team }))), x = e.resolve(s, k.moves, r); s = x.state; return { faits: [...k.events, ...x.events].filter((q) => !q.to || q.to.includes(moi)) as Fait[], fin: x.outcome, moi: moves.find((m) => m.seat === moi)?.choice ?? null }; };
  return { e, modele, manche, monde: () => e.view(s, moi), etat: () => s };
}
/** Monte une scène sur une toile de papier ; `tic` fait passer le temps, `photo` garde l'image. */
export async function monteAuBanc(u: string, mode: string, m: Modele, [w, h]: [number, number], niv: Niveau, dir: string) {
  const c = await catalogue(u), x = c.modes[mode]!(m), packs: Record<string, Pieces> = {}; for (const [role, nom] of Object.entries(x.charge)) packs[role] = await ouvre(fichier(u, c.fichiers[nom]!));
  const el = canvas(w, h), rd = new Rendu(el as never, REGLAGES[niv]); let places: Place[] = []; const s: SceneVolume = x.scene(rd, packs, m, { reduced: E.REDUIT === "1", sound: (n) => E.SONS && console.log("son", n), onImage: (p) => { places = p; }, annonce: (a: Annonce) => E.SONS && console.log("dit", a.sorte, a.n ?? "", Math.round(a.x), Math.round(a.y)), onRepli() {} }); s.resize(w, h);
  // on ne dessine que la dernière image d'une attente : la scène avance pareil, le banc va dix fois plus vite
  const dessine = rd.image.bind(rd); let muet = false; rd.image = ((...a: Parameters<typeof dessine>) => { if (!muet) dessine(...a); }) as typeof rd.image; const tic = async (sec: number, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { muet = t + dt < sec; s.avance(dt); muet = false; for (let i = 0; i < 6; i++) await null; } };
  const photo = (nom: string) => { stats.calls = stats.tris = 0; s.avance(1 / 60); writeFileSync(`${dir}/${nom}.png`, png(el)); if (E.PLACES) writeFileSync(`${dir}/${nom}.json`, JSON.stringify(places.map((q) => ({ ...q, x: q.x / w, y: q.y / h, r: q.r / h })))); console.log(nom, "appels", stats.calls, "triangles", Math.round(stats.tris)); };
  return { s, tic, photo, places: () => places };
}
