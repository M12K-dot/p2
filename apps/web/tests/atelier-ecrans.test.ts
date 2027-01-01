/** Les écrans de L'Atelier d'Or, sans base ni navigateur : on touche chaque panneau comme un élève, et tout ce qu'il laisse valider est accepté par le moteur. */
import { act, createElement as h, useState, type ReactElement } from "react";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, UNIVERSES, botScore, botSkill, fighterOf, shortName, type Ev } from "@p2/pedagogy";
import { MODES_ATELIER } from "@p2/game/src/atelier-d-or";
import { ARRIVEE, MUR, VUES } from "@p2/game/src/atelier-d-or/vues";
import { RATES } from "@p2/game/src/atelier-d-or/rates";
import type { MatchView } from "@/server/univers/service";
import { stockPour, sujets } from "../../../packages/pedagogy/tests/atelier-matiere";
import { installDom, dispatch, type MiniNode } from "./mini-dom";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {}, prefetch() {} }) }));
vi.mock("next/link", () => ({ default: ({ children, href, className }: { children: never; href: string; className?: string }) => h("a", { href, className }, children) }));
vi.mock("@/app/actions/univers", () => ({ createMatchAction: vi.fn() }));
const { doc, body } = installDom();
Object.defineProperty(Object.getPrototypeOf(doc), "options", { get(this: MiniNode) { return this.all((x) => x.nodeName === "OPTION"); } });
const { createRoot } = await import("react-dom/client"), { LocaleProvider } = await import("@/i18n/client");
const { atelierFr } = await import("@/i18n/atelier"), { atelierEn } = await import("@/i18n/atelier-en"), { Choix } = await import("@/components/univers/atelier-d-or/panneaux"), { complete, fresh, outgoing, merge } = await import("@/components/univers/atelier-d-or/choix");
const { Fin } = await import("@/components/univers/atelier-d-or/fin"), { Attente } = await import("@/components/univers/atelier-d-or/attente"), { Preparer } = await import("@/components/univers/atelier-d-or/preparer"), { Accueil } = await import("@/components/univers/atelier-d-or/accueil"), { hud, narrate } = await import("@/components/univers/atelier-d-or/recit"), { coins } = await import("@/components/univers/atelier-d-or/groupes"), { ruleLabel, RULE_LABELS } = await import("@/lib/regles-univers");

const E = "atelier-d-or", TEXTES = { fr: atelierFr, en: atelierEn }, LANGUES = ["fr", "en"] as const;
const page = (l: "fr" | "en", el: ReactElement) => renderToStaticMarkup(h(LocaleProvider, { locale: l, children: el }));
const lire = (html: string) => html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const propre = (html: string, where: string) => { const x = lire(html); expect(x, where).not.toMatch(/undefined|NaN|\[object|\{n\}|—|–/); expect(x.trim().length, where).toBeGreaterThan(12); };
/** Faits montrés par la scène seule, exprès : ils répètent une phrase voisine, ou diraient qui a voté quoi. */
const TUS = new Set(["voix"]), muets = new Set<string>(), raisons = new Set<string>();

describe.each(MODES_ATELIER)("%s", (mode) => {
  const e = ENGINES[`${E}/${mode}`]!;
  it.each(e.variants.flatMap((x) => [1, 2, 3].map((g) => [x, g] as const)))("%s, partie %i : toucher au hasard mène toujours à un coup permis, et chaque écran se lit", async (variant, game) => {
    const want = [e.seats.fill, Math.min(9, e.seats.max), e.seats.min][game - 1]!, n = Math.max(e.seats.min, want + (e.by && want % e.by ? 1 : 0)), r = new Rng(game * 101 + variant.length), gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(game * 31 + i * 977), skill: botSkill(r) })), rules = e.rules.parse({});
    const stock = stockPour(e as never, { seed: game + 2, seats: n, short: game === 1 }), topics = sujets(stock, [{ id: "c", subject: "MATH", label: "c", shapes: ["calculer"] } as never]);
    let s: unknown = e.setup({ seed: game, seats: gens.map((p, i) => ({ bot: i > 0, skill: p.skill, team: 0 })), topics, rules, difficulty: 1, variant, short: game === 1, stock, ...(e.saison ? { saison: { no: 3, semaine: 2, semaines: 4, points: gens.map((_, i) => i * 12), titre: 1 } } : {}) } as never), outcome: ReturnType<typeof e.resolve>["outcome"] = null;
    const codes = [...new Set(topics.map((t) => t.subject))], seats = gens.map((p, i) => ({ i, name: p.name, short: shortName(p.name), look: p.look, team: 0, me: i === 0, ready: false }));
    const vue = (x: object = {}, me: number | null = 0) => ({ id: "x", version: 1, mode, modeName: mode, universe: E, access: "LEVEL", me, seats, teams: 0, turn: 1, round: 1, rounds: 5, max: e.seats.max, fill: e.seats.fill, difficulty: 1, seconds: 150, variant, short: false, split: "libre", code: null, host: true, levelName: "CM2", world: e.view(s, me), log: [], subjects: Object.fromEntries(codes.map((c) => [c, `Matière ${c}`])), signals: [], picks: [], choice: null, status: "PLAYING", step: "choose", until: null, now: new Date().toISOString(), end: null, relayed: false, question: null, copy: null, ...x }) as unknown as MatchView;
    for (const l of LANGUES) propre(page(l, h(Attente, { v: vue({ status: "LOBBY", world: null, code: "ABC234" }), busy: false, onStart() {}, onLeave() {}, onEnd() {} })), "attente");
    let essais = 0;
    for (let t = 0; t < 120 && !outcome; t++) {
      const v = vue(); let mien: unknown = null;
      for (const l of LANGUES) { for (const x of hud(v, TEXTES[l])) expect(x).not.toMatch(/undefined|NaN/); propre(page(l, h(Choix, { v: vue({ step: "watch" }, null), d: {}, set() {}, can: false })), `${mode} vu par l'enseignant`); propre(page(l, h(Choix, { v: vue({ step: "wait" }), d: {}, set() {}, can: false })), `${mode} en attente`); }
      if (e.active(s, 0)) {
        const boite = doc.createElement("div"); body.appendChild(boite); const root = createRoot(boite as never); let brouillon: Record<string, unknown> = {};
        const Sonde = () => { const [d, set] = useState(() => fresh(v)); brouillon = d; return h(LocaleProvider, { locale: "fr", children: h(Choix, { v, d, set, can: true }) }); };
        await act(async () => root.render(h(Sonde)));
        for (const l of LANGUES) propre(page(l, h(Choix, { v, d: brouillon, set() {}, can: true })), `${mode} manche ${t}`);
        for (let k = 0; k < 16; k++) {
          if (complete(v, brouillon)) { essais++; const d = outgoing(v, brouillon); expect(() => e.check(s, 0, d), `${mode} ${JSON.stringify(d)}`).not.toThrow(); mien = d; if (k > 4 && r.next() < 0.3) break; }
          const b = boite.all((x) => (x.nodeName === "BUTTON" || x.nodeName === "SELECT") && !x.disabled && !x.hasAttribute("disabled")); if (!b.length) break;
          const x = b[r.int(0, b.length - 1)]!; await act(async () => { if (x.nodeName === "BUTTON") dispatch(x, "click"); else { const o = x.options as MiniNode[]; x.value = o[r.int(0, o.length - 1)]!.value ?? o[0]!.getAttribute("value"); dispatch(x, "change"); } });
        }
        propre(page("en", h(Choix, { v, d: brouillon, set() {}, can: true })), `${mode} choisi`); await act(async () => root.unmount()); body.removeChild(boite);
        if (mien === null) mien = e.bot(s, 0, r);
      }
      const moves = gens.map((p, i) => ({ p, i })).filter(({ i }) => e.active(s, i)).map(({ p, i }) => { const choice = e.check(s, i, i === 0 ? JSON.parse(JSON.stringify(mien)) : e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? (i === 0 && t % 4 === 3 ? 0 : botScore(p.skill, d.difficulty, r)) : 1; return { seat: i, choice, score, strength: score }; });
      const z = e.resolve(s, moves, r), vus: Ev[] = [...(t % 7 === 0 ? [{ k: "retenue", to: [0] }] : []), ...z.events.filter((x) => !x.to || x.to.includes(0))]; s = z.state; outcome = z.outcome;
      const apres = vue(); for (const x of vus) if (!narrate(apres, [x], atelierFr).length) muets.add(`${x.k}${x.s === 0 ? " moi" : ""}`);
      for (const l of LANGUES) { const lignes = narrate(apres, vus, TEXTES[l]); for (const x of lignes) expect(x, `${mode} ${JSON.stringify(vus)}`).not.toMatch(/undefined|NaN|\[object/); if (vus.some((x) => RATES.has(x.k))) expect(lignes[0], "son raté d'abord").toBe(narrate(apres, vus.filter((x) => RATES.has(x.k)), TEXTES[l])[0]); }
    }
    expect(outcome, "partie finie").not.toBeNull(); expect(essais, "coups complets proposés par l'écran").toBeGreaterThan(0); raisons.add(outcome!.reason);
    for (const l of LANGUES) { expect(TEXTES[l].end.reasons[outcome!.reason], outcome!.reason).toBeTruthy(); for (const mine of [true, false]) for (const me of [0, null]) propre(page(l, h(Fin, { v: vue({ status: "FINISHED", end: { won: outcome!.won, mine, reason: outcome!.reason, stars: mine ? 2 : 0, score: 12, rank: mine ? 1 : 3, xp: 40, merit: { gained: 30, points: 130 }, results: outcome!.results, review: [{ skill: "Une notion", subject: "Français", right: 1, asked: 3, href: null }] } }, me) })), "fin"); }
  }, 60_000);
  it("la fiche, les réglages et l'image du mode existent, dans les deux langues", () => {
    for (const l of LANGUES) {
      const x = TEXTES[l].modes[mode]!; expect(x.steps).toHaveLength(3); for (const y of e.variants) expect(TEXTES[l].variants[y]?.[1], y).toBeTruthy();
      propre(page(l, h(Preparer, { mode, level: "CM2", subjects: [{ code: "MATH", name: "Maths", chapters: [{ id: "a", title: "Un chapitre" }] }], variants: [...e.variants], solo: e.seats.max === 1 })), "réglages");
    }
    for (const k of Object.keys(e.rules.parse({}) as object)) expect(ruleLabel(E, k), k).not.toBe(k);
    expect(VUES[mode]).toBeTypeOf("function");
  });
});

describe("l'univers entier", () => {
  const cles = (o: unknown, p = ""): string[] => (o && typeof o === "object" ? Object.entries(o).flatMap(([k, x]) => cles(x, `${p}.${k}`)) : [p]), dit = (o: unknown): string[] => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(dit) : []);
  it("les deux langues ont les mêmes clés, sans tiret long, et quinze modes", () => {
    expect(cles(atelierEn).sort()).toEqual(cles(atelierFr).sort()); for (const t of [atelierFr, atelierEn]) for (const x of dit(t)) expect(x).not.toMatch(/[—–]/);
    expect(UNIVERSES.find((x) => x.code === E)!.modes.map((m) => m.code)).toEqual(Object.keys(atelierFr.modes)); expect(Object.keys(atelierFr.modes)).toHaveLength(15); expect([...MODES_ATELIER].sort()).toEqual(Object.keys(atelierFr.modes).sort());
    expect(coins(Object.keys(atelierFr.modes).map((code) => ({ code }))).map((g) => g.modes.length)).toEqual([3, 3, 3, 3, 3]); expect(coins([{ code: "un-mode-de-plus" }])[0]!.modes).toHaveLength(1);
  });
  it("chaque mot que les scènes demandent existe, et chaque raison de fin a sa phrase", () => {
    const dir = resolve(import.meta.dirname, "../../../packages/game/src/atelier-d-or"), src = readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(resolve(dir, f), "utf8")).join("\n"), demandes = [...src.matchAll(/\bmot\("([\w-]+)"/g)].map((m) => m[1]!);
    expect(demandes.length).toBeGreaterThan(35); for (const k of [...demandes, "expose", "schema", "probleme", "felee", "ailleurs", "justesse", "sujet", "ordre", "eclat", "eclats", "corail", "turquoise", "titre", "titre-toi", "coupe", "email", "four", "renvoyee", "a-tort", "trouve", "trouve-toi", "pas-mieux", "citation-refusee", "rendue-reponse", "rendue-piege", "palier-0", "palier-1", "palier-2", "palier-3", "palier-4"]) for (const t of [atelierFr, atelierEn]) expect(t.mots[k], k).toBeTruthy();
    const eng = resolve(import.meta.dirname, "../../../packages/pedagogy/src/univers/atelier-d-or"), moteurs = readdirSync(eng).map((f) => readFileSync(resolve(eng, f), "utf8")).join("\n"); for (const m of moteurs.matchAll(/(?:podium|seuil|ensemble)\([^;]*?"([\w-]+)", "([\w-]+)"/g)) for (const k of [m[1]!, m[2]!]) expect(atelierFr.end.reasons[k], k).toBeTruthy();
    for (const k of raisons) expect(atelierFr.end.reasons[k], k).toBeTruthy();
  });
  it("chaque fait public a sa phrase, sauf ceux que la scène montre seule", () => { expect([...muets].filter((x) => !TUS.has(x.replace(" moi", "")) && !["mijote moi", "cite moi"].includes(x)).sort()).toEqual([]); });
  it("les images du site sont celles que le code dessine", () => {
    const dir = resolve(import.meta.dirname, "../public/univers/atelier-d-or"), lis = (n: string) => readFileSync(resolve(dir, `${n}.svg`), "utf8");
    for (const [k, f] of Object.entries(VUES)) expect(lis(k) === f(), k).toBe(true); ARRIVEE.forEach((f, i) => expect(lis(`arrivee-${i + 1}`) === f()).toBe(true)); expect(lis("mur")).toBe(MUR()); expect(existsSync(resolve(import.meta.dirname, "../src/components/univers/atelier-d-or/filigrane.ttf"))).toBe(true);
  });
  it("l'arrivée se lit, et un réglage partagé garde son sens ailleurs", () => { for (const l of LANGUES) propre(page(l, h(Accueil, { first: true })), "arrivée"); expect(ruleLabel("classe-furtive", "rounds")).toBe(RULE_LABELS.rounds); });
  it("toucher la scène ne prend jamais ce qui est déjà pris", () => {
    const v = (mode: string, world: object) => ({ mode, me: 0, world, seats: [], variant: "classique" }) as unknown as MatchView;
    expect(merge(v("le-panier-impose", { pieces: [{ pris: 0 }], panier: [{ servie: true }] }), {}, { piece: 0 })).toEqual({}); expect(merge(v("la-commande-impossible", { etagere: [{ etat: "cassee" }, { etat: "posee" }], places: 5 }), {}, { pose: 0 })).toEqual({}); expect(merge(v("la-commande-impossible", { etagere: [{ etat: "cassee" }, { etat: "posee" }], places: 5 }), {}, { pose: 1 })).toEqual({ ote: 1 });
    expect(merge(v("la-bataille-des-specialites", { phase: "salon", stands: [{ public: 3 }, { public: 0 }] }), {}, { defie: 1 })).toEqual({}); expect(merge(v("l-innovation", { mur: [{ mienne: true }] }), {}, { oeuvre: 0 })).toEqual({}); expect(merge(v("le-marche-des-creations", { etal: [{ mienne: true }] }), {}, { etal: 0 })).toEqual({});
  });
});
