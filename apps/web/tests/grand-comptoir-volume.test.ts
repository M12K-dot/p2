/**
 * L'écran en volume du Grand Comptoir, monté pour de vrai et joué comme un élève, face au vrai moteur de règles : pousser
 * des pièces, forcer une caisse, répondre juste ou faux, aller au bilan. La scène, essayée ailleurs, est une doublure qui
 * répond tout de suite. Ni base ni serveur : l'arbitre est celui de la copie privée.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import { comptoir } from "@p2/pedagogy";
import { volumeEn, volumeFr } from "@/i18n/comptoir-volume";
import type { Fait, Options3D, Phase, Place } from "@p2/game/src/trois-d/types";
import type { SceneModel } from "@p2/game/src/grand-comptoir/planche";

const { doc, body } = installDom(), g = globalThis as unknown as Record<string, unknown>, garde = new Map<string, string>([["p2-univers-version", "3d"]]), memoire = { getItem: (k: string) => garde.get(k) ?? null, setItem: (k: string, v: string) => void garde.set(k, v), removeItem: (k: string) => void garde.delete(k) };
g.localStorage = memoire; g.sessionStorage = memoire; g.location = { search: "", hash: "", href: "" }; g.FormData = class { /* la page garde la réponse en mémoire */ }; g.ResizeObserver = class { observe() {} disconnect() {} };
Object.assign(window, { innerWidth: 390, innerHeight: 844, location: g.location, matchMedia: (q: string) => ({ matches: !/min-width|hover/.test(q), addEventListener() {}, removeEventListener() {} }) });
Object.assign(MiniNode.prototype, { scrollTo() { /* rien ne défile */ }, showModal() {}, close() {}, closest() { return null; } }); Object.assign(doc, { visibilityState: "visible", hidden: false, title: "" });

const S = { juste: true, faits: [] as Fait[], phases: [] as Phase[], cadres: [] as number[][], o: null as Options3D | null, m: null as SceneModel | null, casse: false, n: 0 };
vi.mock("next/navigation", () => import("../apercu/outils/liens"));
vi.mock("next/link", () => import("../apercu/outils/liens"));
vi.mock("@/app/actions/univers", () => import("../apercu/outils/arbitre"));
vi.mock("@/components/univers/volume/image", async (vrai) => ({ ...(await vrai<object>()), saitVolume: () => true }));
vi.mock("@/components/univers/grand-comptoir/stage", async () => { const { createElement } = await import("react"); return { Scene: () => createElement("div", { "data-dessin": "" }) }; });
vi.mock("@/lib/show-correction", async (vrai) => ({ ...(await vrai<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (vrai) => ({ ...(await vrai<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => (S.juste ? "juste" : "faux") }));
vi.mock("../../../packages/pedagogy/src/validate", async (vrai) => ({ ...(await vrai<object>()), grade: (_s: unknown, a: string) => ({ status: "graded", correct: a === "juste", score: a === "juste" ? 1 : 0, errorType: null, given: a, expected: "juste", feedback: "", method: null }) }));
vi.mock("@p2/game/src/comptoir-3d", () => ({ monteComptoir3D: async (_el: unknown, m: SceneModel, o: Options3D) => {
  if (S.casse) throw new Error("carte graphique absente"); S.o = o; S.m = m; S.n++; o.progres?.(1);
  return { set: (x: SceneModel) => { S.m = x; }, phase: (p: Phase) => { if (S.phases.at(-1) !== p) S.phases.push(p); }, cadre: (b: number, d: number) => { S.cadres.push([b, d]); }, resize() {}, destroy() {}, entree: async () => {}, niveau: () => "haute", vise: () => null, play: async (f: Fait[]) => { S.faits.push(...f); } };
} }));

const { act, createElement: h } = await import("react"), { createRoot } = await import("react-dom/client"), { Play } = await import("@/components/univers/grand-comptoir/play"), { AmbianceProvider } = await import("@/components/univers/grand-comptoir/ambiance"), { LocaleProvider } = await import("@/i18n/client"), { charge, ouvre, vue } = await import("../apercu/outils/arbitre");
g.fetch = async () => ({ status: 200, json: async () => JSON.parse(JSON.stringify(vue())) as unknown });
beforeAll(async () => { const { questions } = await import("../apercu/outils/questions.mts"); charge(questions(), { code: "grand-comptoir", moteurs: Object.fromEntries(Object.entries(comptoir.COMPTOIR_ENGINES).map(([k, m]) => [k.split("/")[1]!, m])) }); }, 240_000);

const a = (n: MiniNode, k: string) => n.hasAttribute(k), eteint = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || a(n, "disabled"), pose = async (ms = 15) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
async function monte(graine: number, lang: "fr" | "en" = "fr", variante = "classique", code = "la-vente-aux-encheres", nom = "La Vente aux enchères") {
  Object.assign(S, { faits: [], phases: [], cadres: [], n: 0 }); const box = doc.createElement("div"); body.appendChild(box); const erreurs: string[] = [], guet = vi.spyOn(console, "error").mockImplementation((...x) => void erreurs.push(x.map(String).join(" ").slice(0, 300))), racine = createRoot(box as unknown as HTMLElement);
  await act(async () => racine.render(h(LocaleProvider, { locale: lang, children: h(AmbianceProvider, { children: h(Play, { initial: JSON.parse(JSON.stringify(ouvre(code, nom, { graine, variante }))), retour: "/" }) }) }))); await pose();
  const un = (k: string) => box.all((n) => a(n, k))[0], clic = async (n: MiniNode, type = "click") => { await act(async () => { dispatch(n, type, { detail: 0 }); }); await pose(); };
  return { box, un, clic, erreurs, points: () => box.all((n) => a(n, "data-point")), texte: () => box.textContent, nomme: (l: string) => box.all((n) => n.getAttribute("aria-label") === l)[0], fin: async () => { await act(async () => racine.unmount()); guet.mockRestore(); body.removeChild(box); } };
}
type Ecran = Awaited<ReturnType<typeof monte>>;
const jusqua = async (s: Ecran, vrai: () => boolean, quoi: string) => { for (let i = 0; i < 500 && !vrai(); i++) await pose(20); expect(vrai(), `${quoi} : ${s.texte().slice(0, 300)}`).toBe(true); };
const peint = async (s: Ecran, nom: string) => { if (process.env.PEINTRE) { const { writeFileSync, mkdirSync } = await import("node:fs"); mkdirSync(process.env.PEINTRE, { recursive: true }); writeFileSync(`${process.env.PEINTRE}/${nom}.json`, JSON.stringify(arbre(s.box))); } };
/** L'écran mis à plat, pour le dessiner sans navigateur. */
function arbre(n: MiniNode): unknown { const x = n as unknown as { nodeType: number; nodeName: string; data?: string; nodeValue?: string; childNodes: MiniNode[]; attributes?: unknown; style?: object; innerHTML?: string; value?: unknown }; return x.nodeType === 3 ? (x.nodeValue ?? x.data ?? "") : { t: x.nodeName.toLowerCase(), a: Object.fromEntries(["class", "data-vise", "data-zone", "data-vu", "data-fini", "data-point", "aria-pressed", "disabled", "viewBox", "d", "fill", "stroke", "stroke-width"].flatMap((k) => (n.hasAttribute(k) ? [[k, n.getAttribute(k)]] : []))), off: eteint(n), s: x.style ?? {}, h: x.innerHTML ?? "", c: x.childNodes.map(arbre) }; }

/** Joue jusqu'au bilan : `reussit` dit si la prochaine réponse est juste. */
async function joue(s: Ecran, reussit: (n: number) => boolean) {
  let mises = 0, ouvertes = 0, questions = 0, grandes = 0;
  for (let k = 0; k < 400; k++) {
    const x = s.texte(); expect(x, x.slice(0, 400)).not.toMatch(/undefined|NaN|\[object|Infinity/); if (S.phases.at(-1) === "fin" && s.box.all((n) => n.nodeName === "H1").length) return { mises, ouvertes, questions, grandes };
    if (s.box.all((n) => n.getAttribute("aria-busy") === "true").length) { await pose(30); continue; }
    const suite = s.box.all((n) => a(n, "data-suite") && n.nodeName === "BUTTON")[0], f = s.box.all((n) => n.getAttribute("id") === "coup")[0], v = s.un("data-valider");
    if (suite) { await peint(s, `correction-${S.juste ? "juste" : "ratee"}`); await s.clic(suite); continue; }
    if (f) { await peint(s, "question"); S.juste = reussit(questions++); await s.clic(f, "submit"); continue; }
    if (v && s.points().length === 4) { const p = s.points().filter((n) => !eteint(n)); if (p.length === 3 && mises % 3 !== 2) { for (const i of mises % 3 ? [1, 0] : [2, 2, 2, 1]) { const q = s.points()[i]!; if (!eteint(q)) await s.clic(q); } } await peint(s, `enchere-${mises}`); mises++; await s.clic(v); continue; }
    if (v) { const p = s.points(); expect([1, 2]).toContain(p.length); await peint(s, p.length === 1 ? "caisse" : "petites"); ouvertes++; if (p.length === 1) grandes++; if (ouvertes % 2) { await act(async () => { dispatch(p[0]!, "click", { detail: 0 }); }); await pose(); if (p.length === 2) await s.clic(s.points()[0] ?? p[0]!); } else { if (eteint(v)) await s.clic(p[p.length - 1]!); await s.clic(s.un("data-valider") ?? v); } continue; }
    await pose(40);
  }
  throw new Error(`pas de fin : ${s.texte().slice(0, 500)}`);
}

describe("La Vente aux enchères en volume", () => {
  it("se joue du décompte au bilan, et chaque manche est racontée", async () => {
    const s = await monte(57); await jusqua(s, () => !!s.un("data-valider"), "premier choix"); const n = await joue(s, (k) => k % 3 !== 1); await peint(s, "bilan"); expect(n.mises).toBeGreaterThanOrEqual(3); expect(n.questions).toBe(n.ouvertes); expect(n.grandes).toBeGreaterThan(0); expect(S.faits.length).toBeGreaterThan(8); expect(S.phases[0]).toBe("entree"); for (const p of ["choix", "question", "recit", "fin"] as const) expect(S.phases).toContain(p); expect(s.un("data-dessin")).toBeFalsy(); expect(s.erreurs).toEqual([]); await s.fin();
  }, 120_000);
  it("une pile touchée s'ajoute à la mise, une pièce glissée aussi, et tout se reprend", async () => {
    const s = await monte(6); await jusqua(s, () => !!s.un("data-valider"), "premier choix"); const mise = () => (S.m!.pick as { mise: number }).mise; expect(mise()).toBe(0); expect(s.un("data-valider")!.textContent).toContain("Ne pas miser");
    await s.clic(s.points()[2]!); expect(mise()).toBe(20); await s.clic(s.points()[0]!); expect(mise()).toBe(25); await s.clic(s.nomme("Plus")!); expect(mise()).toBe(26); await s.clic(s.nomme("Moins")!); expect(s.un("data-valider")!.textContent).toContain("Miser 25"); await s.clic(s.nomme(volumeFr.vente.reprendre)!); expect(mise()).toBe(0); expect(s.nomme(volumeFr.vente.reprendre)).toBeFalsy();
    for (let i = 0; i < 9; i++) await s.clic(s.points()[2]!); const w = S.m!.world as { bourse: number }; expect(mise()).toBeLessThanOrEqual(w.bourse); expect(w.bourse - mise()).toBeLessThan(20); expect(eteint(s.points()[2]!)).toBe(true); expect(s.erreurs).toEqual([]); await s.fin();
  }, 60_000);
  it("en anglais, sans un mot de français", async () => {
    const s = await monte(8, "en", "sans-cachet"); await jusqua(s, () => !!s.un("data-valider"), "premier choix"); expect(s.texte()).toContain("Don't bid"); await s.clic(s.points()[1]!); expect(s.texte()).toContain(volumeEn.vente.miser(10)); for (const x of ["Miser", "Reprendre", "Manche", "facile", "jetons"]) expect(s.texte()).not.toContain(x); expect(s.nomme(volumeEn.vente.reprendre)).toBeTruthy(); expect(S.o!.annonce).toBeTruthy(); await s.fin();
  }, 60_000);
  it("si la 3D ne part pas, la partie continue avec la version gravée", async () => {
    S.casse = true; const s = await monte(57); await jusqua(s, () => !!s.un("data-dessin"), "version gravée"); expect(s.texte()).toMatch(/La 3D ne tient pas/); S.casse = false; garde.delete("p2-univers-3d-echec"); await s.fin();
  }, 60_000);
});

/** Les autres modes : chacun se joue jusqu'au bilan avec ses points, ses ordres et son grand bouton. */
const AUTRES: { code: string; nom: string; /** La première version, si elle ne s'appelle pas « classique ». */ base?: string; variante: string; points: number; francais: string[] }[] = [
  { code: "l-investissement-risque", nom: "L'Investissement risqué", variante: "brume", points: 3, francais: ["Barge ", "Voilier", "Raté", "bateau"] },
  { code: "le-marche-fluctuant", nom: "Le Marché fluctuant", variante: "caravanes", points: 7, francais: ["Vendre", "Garder", "caisse", "matière"] },
  { code: "la-dette", nom: "La Dette", variante: "vent", points: 4, francais: ["planche", "Rembourser", "facile"] },
  { code: "le-capital-initial", nom: "Le Capital initial", variante: "vogue", points: 4, francais: ["Placer", "étal", "Juste"] },
  { code: "la-banque", nom: "La Banque", variante: "un-seul-taux", points: 0, francais: ["Afficher", "Emprunter", "banque", "projet"] },
  { code: "le-travail-force", nom: "Le Travail forcé", variante: "classique", points: 4, francais: ["Trier", "Porter", "outil", "tâche"] },
  { code: "le-jeu-des-allumettes", nom: "Le Jeu des allumettes", base: "une-rangee", variante: "trois-rangees", points: 0, francais: ["retirer", "rangée", "lanterne"] },
  { code: "le-marche-noir", nom: "Le Marché noir", variante: "faussaires", points: 0, francais: ["Vérifier", "caisse", "corde"] },
  { code: "la-course-au-million", nom: "La Course au million", variante: "paliers", points: 3, francais: ["palier", "Verrouiller", "Retour"] },
  { code: "la-double-ou-rien", nom: "La Double ou rien", variante: "triple", points: 0, francais: ["Hisser", "coffre", "caisse"] },
  { code: "le-contrat-dangereux", nom: "Le Contrat dangereux", variante: "petites-lignes", points: 9, francais: ["Signer", "contrat", "ligne", "Rayer"] },
  { code: "la-crise-economique", nom: "La Crise économique", variante: "tempete", points: 4, francais: ["pilier", "abri", "Étayer"] },
  { code: "le-dernier-solvable", nom: "Le Dernier solvable", variante: "sans-envoi", points: 8, francais: ["facture", "Tampon", "voisin", "réserve"] },
  { code: "le-grand-jeu-financier", nom: "Le Grand jeu financier", variante: "krach", points: 7, francais: ["maison", "fanion", "Acheter", "jetons"] },
];
async function joueTout(s: Ecran, m: (typeof AUTRES)[number], reussit: (n: number) => boolean, lang: "fr" | "en") {
  let choix = 0, questions = 0;
  // le registre donne ce que la version classique garde sous les yeux : chaque joueur, et les prix passés
  const t = lang === "fr" ? volumeFr : volumeEn; await s.clic(s.nomme(t.joueurs)!); const r = s.nomme(t.chacun)!, l = r.all((n) => n.nodeName === "LI"), cours = (S.m!.world as { etals?: { histoire?: number[] }[]; maisons?: unknown[] }), prix = m.code === "le-marche-fluctuant" ? cours.etals!.length : m.code === "le-grand-jeu-financier" ? cours.maisons!.length : 0;
  expect(l.length).toBe(S.m!.seats.length + prix); expect(l.every((n) => /\d|dehors|out/.test(n.textContent ?? "") || n.all((x) => x.nodeName === "svg").length > 0)).toBe(true); await peint(s, `${m.code}-registre`); await s.clic(s.nomme(t.joueurs)!); expect(s.nomme(t.chacun)).toBeFalsy();
  for (let k = 0; k < 500; k++) {
    const x = s.texte(); expect(x, x.slice(0, 400)).not.toMatch(/undefined|NaN|\[object|Infinity/); if (lang === "en" && questions < 2) for (const q of m.francais) expect(x.replaceAll(m.nom, "")).not.toContain(q); if (S.phases.at(-1) === "fin" && s.box.all((n) => n.nodeName === "H1").length) return { choix, questions };
    if (s.box.all((n) => n.getAttribute("aria-busy") === "true").length) { await pose(20); continue; }
    const suite = s.box.all((n) => a(n, "data-suite") && n.nodeName === "BUTTON")[0], f = s.box.all((n) => n.getAttribute("id") === "coup")[0], v = s.un("data-valider");
    if (suite) { await s.clic(suite); continue; } if (f) { await peint(s, `${m.code}-question`); S.juste = reussit(questions++); await s.clic(f, "submit"); continue; }
    if (v) {
      const tous = s.points(); if (m.points) expect(tous.length).toBe(m.points); for (const n of tous) expect(n.getAttribute("aria-label")!.length).toBeGreaterThan(2); const ouverts = tous.filter((n) => !eteint(n)); expect(ouverts.length).toBeGreaterThan(0); if (!choix) await peint(s, `${m.code}-debut`); const q = ouverts[choix % ouverts.length]!; if (q.getAttribute("aria-pressed") !== "true") await s.clic(q); expect(eteint(s.un("data-valider")!), `${m.code} : le point touché suffit`).toBe(false); await peint(s, `${m.code}-${choix}`);
      if (choix % 3 === 1) { const o = s.box.all((n) => n.nodeName === "BUTTON" && /tampon creux/.test(n.getAttribute("class") ?? "") && a(n, "aria-pressed") && !eteint(n)); if (o.length) { await s.clic(o[o.length - 1]!); await peint(s, `${m.code}-ordre`); } } choix++; await s.clic(s.un("data-valider")!); continue;
    }
    await pose(25);
  }
  throw new Error(`pas de fin : ${s.texte().slice(0, 500)}`);
}
describe("Les autres modes du Grand Comptoir en volume", () => {
  for (const m of AUTRES) {
    it(`${m.nom} : du premier choix au bilan, réussites et ratés mêlés`, async () => { const s = await monte(7, "fr", m.base ?? "classique", m.code, m.nom); await jusqua(s, () => !!s.un("data-valider"), "premier choix"); const n = await joueTout(s, m, (k) => k % 3 !== 1, "fr"); expect(n.choix).toBeGreaterThan(2); expect(S.faits.length).toBeGreaterThan(5); expect(s.un("data-dessin")).toBeFalsy(); expect(s.erreurs).toEqual([]); await s.fin(); }, 120_000);
    it(`${m.nom} : la seconde version, en anglais`, async () => { const s = await monte(5, "en", m.variante, m.code, m.nom); await jusqua(s, () => !!s.un("data-valider"), "premier choix"); const n = await joueTout(s, m, (k) => k % 2 === 0, "en"); expect(n.choix).toBeGreaterThan(2); expect(s.erreurs).toEqual([]); await s.fin(); }, 120_000);
  }
});
