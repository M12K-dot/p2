/**
 * Les Cent Cartes sans serveur : des parties entières jouées par les vraies règles, et à chaque manche ce que
 * l'élève lit (récit, ligne d'état, panneau de choix), dans les deux langues. Aucun trou, aucun mot oublié.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, cartes, fighterOf, type Ev } from "@p2/pedagogy";
import { MOTS_SCENE } from "@p2/game/src/cent-cartes/mots";
import { cartesEn, cartesFr, type CartesTexte } from "@/i18n/cent-cartes";
import { LocaleProvider } from "@/i18n/client";
import { ruleLabel } from "@/lib/regles-univers";
import { Panneau, complet, neuf, type Choix } from "@/components/univers/cent-cartes/choix";
import { etat, raconter } from "@/components/univers/cent-cartes/recit";
import { ENSEMBLE, SALLES } from "@/components/univers/cent-cartes/salles";
import { aDire } from "@/components/univers/cent-cartes/voix";
import { REFUS_CARTES, exigeCartes } from "@/server/univers/cent-cartes";
import { paquet } from "../../../packages/pedagogy/tests/cent-cartes-sim";
import type { MatchView } from "@/server/univers/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
const LANGUES = [["fr", cartesFr], ["en", cartesEn]] as const, N = 6, MODES = Object.entries(cartes.CARTES_ENGINES).map(([k, e]) => [k.split("/")[1]!, e] as const);
/** À moi, ou jugé d'un mot. */
const A_MOI = { fr: /\b(tu|toi|te|ton|ta|tes)\b|\bt'|^(Raté|Presque)/i, en: /\byou(r|rs)?\b|^(Missed|Almost)/i } as const;
const TROU = /undefined|\bNaN\b|\[object|\{[a-zA-Z]+[:}]|Infinity|\bnull\b/;
function vue(mode: string, variant: string, world: unknown, me: number | null, step: MatchView["step"], round = 1): MatchView {
  return { id: "x", version: 1, status: "PLAYING", universe: "cent-cartes", mode, modeName: mode, access: "LEVEL", code: null, host: false, levelName: null, variant, short: false, difficulty: 1, seconds: 0, teams: 0, split: "libre", max: 40, fill: N, me, seats: Array.from({ length: N }, (_, i) => { const f = fighterOf(i + 3); return { i, name: f.name, short: `Nom${i}`, look: f.look, me: i === me, team: i % 2, ready: false }; }), turn: 1, round, rounds: 8, until: null, now: new Date(0).toISOString(), step, choice: null, question: null, picks: [], signals: [], relayed: false, world, log: [], subjects: {}, end: null } as unknown as MatchView;
}
const DIR = path.resolve(__dirname, "../../../packages/pedagogy/src/univers/cent-cartes"), SOURCES = readdirSync(DIR).map((f) => readFileSync(path.join(DIR, f), "utf8")).join("\n");
const panneau = (v: MatchView, c: Choix, lang: "fr" | "en") => renderToStaticMarkup(h(LocaleProvider, { locale: lang, children: h(Panneau, { v, c, set: () => {} }) })).replace(/<svg[\s\S]*?<\/svg>/g, ""), texte = (html: string) => html.replace(/<[^>]+>/g, " ");

describe.each(MODES)("%s", (mode, e) => {
  const vus = new Set<string>(), nb = N;
  const partie = (seed: number, variant: string, part: number, chaque: (o: { avant: unknown; s: unknown; ev: Ev[]; fin: { reason: string } | null; me: number; t: number }) => void) => {
    const r = new Rng(seed * 31), me = seed % 3; let s = e.setup({ seed, seats: Array.from({ length: nb }, (_, i) => ({ bot: i !== me, skill: 0.55, team: e.teams ? i % 2 : 0 })), topics: [], rules: e.rules.parse({}), difficulty: 1, variant, short: seed % 2 === 0, week: 0, calme: seed % 5 === 0, paquet: paquet(e, { seed, seats: nb }) });
    for (let t = 0; t < 30; t++) {
      const avant = s, moves = Array.from({ length: nb }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), x = !d || r.next() < part ? 1 : 0; return { seat: i, choice: c, score: x, strength: x }; }), o = e.resolve(s, moves, r); s = o.state;
      chaque({ avant, s, ev: o.events as Ev[], fin: o.outcome, me, t }); if (o.outcome) return;
    }
  };
  it.each([...e.variants])("%s : tout ce qui arrive se raconte, et chaque panneau se lit", (variant) => {
    for (let seed = 1; seed <= 10; seed++) partie(seed, variant, seed % 4 === 0 ? 0.25 : 0.75, ({ avant, s, ev, fin, me, t }) => {
      if (seed <= 4) for (const [lang, g] of LANGUES) {
        const st = avant as never, tour = e.clock(st).round, v = vue(mode, variant, e.view(st, me), me, e.active(st, me) ? "choose" : "out", tour); expect(etat(v, g).join(" | ")).not.toMatch(TROU);
        if (e.active(st, me)) { const c = e.check(st, me, e.bot(st, me, new Rng(seed + t))) as Choix; expect(complet(v, c)).toBe(true); const n = neuf(v); if (n) expect(e.check(st, me, n)).toEqual(n); for (const x of [n, c]) { const m = panneau(v, x, lang); expect(texte(m)).not.toMatch(TROU); expect(m).toMatch(/<button/); expect(m).not.toContain("—"); } }
        expect(texte(panneau(vue(mode, variant, e.view(st, null), null, "watch", tour), null, lang))).not.toMatch(TROU);
      }
      for (const [lang, g] of LANGUES) for (const qui of [me, null]) {
        const v = vue(mode, variant, e.view(s as never, qui), qui, "wait"); expect(etat(v, g).join()).not.toMatch(TROU);
        for (const x of ev) { vus.add(x.k); for (const p of raconter(v, [x], g)) { expect(p, `${lang} ${JSON.stringify(x)}`).not.toMatch(TROU); expect(p.trim().length).toBeGreaterThan(6); } } expect(raconter(v, ev, g).length).toBeLessThanOrEqual(12);
      }
      if (fin) for (const [, g] of LANGUES) expect(g.fin.raisons[fin.reason], fin.reason).toBeTruthy();
    });
  }, 60_000);
  it("chaque fait a sa phrase, la mienne dit « tu », et aucune phrase ne sert à rien", () => {
    for (const [lang, g] of LANGUES) { for (const k of vus) { const p = g.faits[mode]?.[k]; expect(p, `${lang} ${mode} ${k}`).toBeTruthy(); if (typeof p !== "string") { expect(p![0], k).toMatch(A_MOI[lang]); expect(p![1]).not.toBe(p![0]); } } for (const k of Object.keys(g.faits[mode]!)) if (k !== "rate") expect(SOURCES.includes(`"${k}"`), `${mode} ${k}`).toBe(true); }
  });
  it("mon propre raté se lit en premier, et rien ne l'accompagne à mon nom", () => {
    for (let seed = 1; seed <= 6; seed++) partie(seed, e.variants[0]!, 0.5, ({ s, ev, me }) => { if (!ev.some((x) => x.k === "rate" && x.s === me)) return; const l = raconter(vue(mode, e.variants[0]!, e.view(s as never, me), me, "wait"), ev, cartesFr); expect(l.slice(0, 2).join(" ")).toContain("Raté. Rien ne part"); for (const x of ev) if (x.s === me) expect(["rate", "qualifie", "repeche-table", "repeche"], `${mode} ${x.k}`).toContain(x.k); });
  });
  it("a sa fiche, son médaillon, sa salle, et des réglages nommés pour l'administration", () => {
    for (const [, g] of LANGUES) { const f = g.modes[mode]!; expect(f.steps).toHaveLength(3); for (const x of [f.short, f.brief, f.win, f.lose, ...f.steps, g.medaillons[mode]!]) expect(x.length).toBeGreaterThan(6); for (const v of e.variants) expect(g.variantes[v]?.[0], v).toBeTruthy(); }
    expect(SALLES.filter(([, l]) => (l as readonly string[]).includes(mode))).toHaveLength(1);
    for (const k of Object.keys(e.rules.parse({}) as object)) expect(ruleLabel("cent-cartes", k), k).not.toBe(k);
    const s = e.setup({ seed: 3, seats: Array.from({ length: 4 }, (_, i) => ({ bot: i > 0, skill: 0.5, team: i % 2 })), topics: [], rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: true, week: 0, calme: false, paquet: paquet(e, { seed: 3, seats: 4 }) });
    expect(ENSEMBLE.has(mode), "la fiche dit que les guerriers attendent un élève").toBe([0, 1, 2, 3].some((i) => (e.camp ? e.camp(s, i) : e.teams ? i % 2 : null) !== null));
  });
});

/** Deux objets de textes ont les mêmes clés, à toute profondeur. */
function memes(a: unknown, b: unknown, ou = ""): void {
  expect(typeof b, ou).toBe(typeof a); if (!a || typeof a !== "object") { if (typeof a === "string") expect((b as string).length > 0, ou).toBe(a.length > 0); return; }
  expect(Object.keys(b as object).sort(), ou).toEqual(Object.keys(a).sort()); for (const [k, x] of Object.entries(a)) memes(x, (b as Record<string, unknown>)[k], `${ou}.${k}`);
}
const chaines = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(chaines) : []);
describe("les textes", () => {
  it("français et anglais ont les mêmes clés", () => memes(cartesFr, cartesEn satisfies CartesTexte));
  it("l'anglais ne garde pas de français ; aucun nom, aucun vers d'une œuvre protégée", () => {
    for (const x of chaines(cartesEn)) expect(x).not.toMatch(/[éèêàçùô]|\b(le|les|une|des|tu|avec|réponse)\b/);
    for (const x of [...chaines(cartesFr), ...chaines(cartesEn), ...Object.values(MOTS_SCENE.fr), ...Object.values(MOTS_SCENE.en)]) { expect(x, x).not.toMatch(/chihaya|arata|taichi|hyakunin|naniwazu|ogura|mizusawa|competitive karuta/i); expect(x, x).not.toContain("—"); }
  });
  it("les quinze modes sont là, partout", () => { const l = MODES.map(([m]) => m).sort(); expect(l).toHaveLength(15); expect(Object.keys(cartesFr.modes).sort()).toEqual(l); expect(Object.keys(cartesFr.faits).sort()).toEqual(l); expect(Object.keys(cartes.CARTES_EN)).toHaveLength(16); for (const m of l) expect(ENGINES[`cent-cartes/${m}`]).toBeTruthy(); });
  it("chaque refus d'une règle a sa phrase", () => {
    const dir = path.resolve(__dirname, "../../../packages/pedagogy/src/univers/cent-cartes"), src = readdirSync(dir).map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n"), service = readFileSync(path.resolve(__dirname, "../src/server/univers/service.ts"), "utf8"), codes = new Set([...src.matchAll(/RuleError\("([a-z-]+)"/g)].map((m) => m[1]!)); expect(codes.size).toBeGreaterThan(4);
    for (const c of codes) if (c !== "invalide" && c !== "sans-sujet") expect(c in REFUS_CARTES || service.includes(`"${c}":`) || service.includes(`${c}: [`), c).toBe(true);
    for (const c of Object.keys(REFUS_CARTES)) expect(src.includes(`"${c}"`), `phrase sans usage : ${c}`).toBe(true);
  });
  it("trop peu de cartes : le mode le dit avant d'ouvrir, sans rien inventer", async () => {
    const pool = { rows: [], chapters: [] } as never, b = { subjects: [], chapters: [], difficulty: 1 } as never;
    for (const [m, e] of MODES) { await expect(exigeCartes(e as never, pool, b, { short: true, variant: "" }), m).rejects.toThrow(/pas encore assez de cartes/); await expect(exigeCartes(e as never, pool, b, { short: true, variant: "" }, "en"), m).rejects.toThrow(/enough cards/); }
  });
  it("Tala lit les signes en mots, dans la langue de la leçon", () => {
    expect(aDire("3² + 4² = 25", false)).toBe("3 au carré plus 4 au carré égale 25"); expect(aDire("2/3", true)).toBe("2 over 3"); expect(aDire("x ≤ −5", false)).toBe("x inférieur ou égal à moins 5"); expect(aDire("porte-monnaie", false)).toBe("porte-monnaie"); expect(aDire("20 °C", true)).toBe("20 degrees Celsius");
  });
});
