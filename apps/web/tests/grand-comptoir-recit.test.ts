/**
 * Le Grand Comptoir sans serveur : des parties entières jouées par les vraies règles, et à chaque manche
 * ce que l'élève lit (récit, ligne d'état, guichet de choix), dans les deux langues. Aucun trou, aucun mot oublié.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, comptoir, fighterOf, type Ev } from "@p2/pedagogy";
import { MODES_COMPTOIR } from "@p2/game/src/grand-comptoir/vignettes";
import { MOTS_SCENE } from "@p2/game/src/grand-comptoir/mots";
import { comptoirEn, comptoirFr, type ComptoirTexte } from "@/i18n/comptoir";
import { LocaleProvider } from "@/i18n/client";
import { ruleLabel } from "@/lib/regles-univers";
import { complet, neuf } from "@/components/univers/grand-comptoir/choix";
import { Guichet } from "@/components/univers/grand-comptoir/guichet";
import { etat, raconter } from "@/components/univers/grand-comptoir/recit";
import { SALLES, rateDe } from "@/components/univers/grand-comptoir/salles";
import { REFUS_COMPTOIR } from "@/server/univers/refus-comptoir";
import { play, TOPICS } from "../../../packages/pedagogy/tests/univers-sim";
import type { MatchView } from "@/server/univers/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
const LANGUES = [["fr", comptoirFr], ["en", comptoirEn]] as const, N = 6, MODES = Object.entries(comptoir.COMPTOIR_ENGINES).map(([k, e]) => [k.split("/")[1]!, e] as const);
const NOMS: Record<string, string> = { MATH: "Maths", HIST: "Histoire", PHYSICS: "Physique", CHEMISTRY: "Chimie", FR: "Français" };
/** À moi, ou jugé d'un mot : « Raté », « Juste ». */
const A_MOI = { fr: /\b(tu|toi|te|ton|ta|tes)\b|\bt'|^(Raté|Juste|Palier|Pile)/i, en: /\byou(r|rs)?\b|^(Missed|Wrong|Right|Correct|Step|Floor|Full)/i } as const;
/** Faits sans phrase pour qui les vit : un autre fait de la manche les lui dit mieux. */
const MUETS = new Set(["le-marche-noir/troque", "le-marche-noir/verifie", "le-grand-jeu-financier/nouvelle"]);
const TROU = /undefined|NaN|\[object|\{[a-zA-Z]\}|Infinity|null/;
function vue(mode: string, variant: string, world: unknown, me: number | null, step: MatchView["step"], choice: unknown = null): MatchView {
  return { id: "x", version: 1, status: "PLAYING", universe: "grand-comptoir", mode, modeName: mode, access: "LEVEL", code: null, host: false, levelName: null, variant, short: false, difficulty: 1, seconds: 0, teams: 0, split: "libre", max: 40, fill: N, me, seats: Array.from({ length: N }, (_, i) => { const f = fighterOf(i + 3); return { i, name: f.name, short: `Nom${i}`, look: f.look, me: i === me, team: 0, ready: false }; }), turn: 1, round: 1, rounds: 8, until: null, now: new Date(0).toISOString(), step, choice, question: null, picks: [], signals: [], relayed: false, world, log: [], subjects: NOMS, end: null } as unknown as MatchView;
}
const guichet = (v: MatchView, c: ReturnType<typeof neuf>, lang: "fr" | "en") => renderToStaticMarkup(h(LocaleProvider, { locale: lang, children: h(Guichet, { v, c, set: () => {} }) })).replace(/<svg[\s\S]*?<\/svg>/g, "");
const texte = (html: string) => html.replace(/<[^>]+>/g, " ");

describe.each(MODES)("%s", (mode, e) => {
  const vus = new Set<string>();
  it.each([...e.variants])("%s : tout ce qui arrive se raconte, et chaque guichet se lit", (variant) => {
    for (let seed = 1; seed <= 14; seed++) {
      const r = new Rng(seed * 31), me = seed % 3; let s = e.setup({ seed, seats: Array.from({ length: N }, (_, i) => ({ bot: i !== me, skill: 0.55, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant, short: seed % 2 === 0 } as never);
      for (let t = 0; t < 60; t++) {
        const avant = s, actif = e.active(s, me);
        if (seed <= 4) for (const [lang, g] of LANGUES) {
          const v = vue(mode, variant, e.view(s, me), me, actif ? "choose" : "out");
          expect(etat(v, g).join(" | ")).not.toMatch(TROU);
          if (actif) { const c = e.check(s, me, e.bot(s, me, new Rng(seed + t))); expect(complet(v, c as never), `${mode} ${JSON.stringify(c)}`).toBe(true); for (const x of [neuf(v), c as never]) { const m = guichet(v, x, lang); expect(texte(m)).not.toMatch(TROU); if (!complet(v, neuf(v))) expect(m).toMatch(/<button/); } }
          expect(texte(guichet(vue(mode, variant, e.view(s, null), null, "watch"), null, lang))).not.toMatch(TROU);
        }
        const moves = Array.from({ length: N }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), ok = !d || r.next() < (seed % 4 === 0 ? 0.25 : 0.7); return { seat: i, choice: c, score: ok ? 1 : 0.2, strength: ok ? 1 : 0.2 }; });
        const o = e.resolve(s, moves, r); s = o.state;
        for (const [lang, g] of LANGUES) for (const qui of [me, null]) {
          const v = vue(mode, variant, e.view(s, qui), qui, "wait");
          for (const x of o.events as Ev[]) { vus.add(x.k); const l = raconter(v, [x], g); for (const p of l) { expect(p, `${lang} ${JSON.stringify(x)}`).not.toMatch(TROU); expect(p.trim().length).toBeGreaterThan(6); } }
          const tout = raconter(v, o.events as Ev[], g); expect(new Set(tout).size).toBeLessThanOrEqual(12);
        }
        void avant; if (o.outcome) { for (const [, g] of LANGUES) expect(g.fin.raisons[o.outcome.reason], o.outcome.reason).toBeTruthy(); break; }
      }
    }
  }, 60_000);
  it("chaque fait a sa phrase, et la mienne dit « tu »", () => {
    for (const [lang, g] of LANGUES) for (const k of vus) {
      const p = g.faits[mode]?.[k]; if (p === "" && MUETS.has(`${mode}/${k}`)) continue; expect(p, `${lang} ${mode} ${k}`).toBeTruthy();
      if (typeof p !== "string") { if (MUETS.has(`${mode}/${k}`)) expect(p![0]).toBe(""); else expect(p![0], k).toMatch(A_MOI[lang]); expect(p![1]).not.toBe(p![0]); }
    }
  });
  it("mon propre raté se lit en premier", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = new Rng(seed); let s = e.setup({ seed, seats: Array.from({ length: N }, (_, i) => ({ bot: i > 0, skill: 0.5, team: 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: true } as never);
      for (let t = 0; t < 12; t++) {
        if (!e.active(s, 0)) break;
        const moves = Array.from({ length: N }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: i ? 1 : 0, strength: i ? 1 : 0 })), pose = e.demand(s, 0, moves[0]!.choice), o = e.resolve(s, moves, r); s = o.state;
        if (pose && o.events.some((x) => x.s === 0)) expect(raconter(vue(mode, e.variants[0]!, e.view(s, 0), 0, "wait"), o.events, comptoirFr)[0]).toMatch(A_MOI.fr);
        if (o.outcome) break;
      }
    }
  });
  it("a sa fiche, son poinçon, sa salle, son coût d'un raté, et des réglages nommés pour l'administration", () => {
    for (const [, g] of LANGUES) { const f = g.modes[mode]!; expect(f.steps).toHaveLength(3); for (const x of [f.short, f.brief, f.win, f.lose, ...f.steps, g.poincons[mode]!, g.prep[rateDe(mode)]]) expect(x.length).toBeGreaterThan(8); for (const v of e.variants) expect(g.variantes[v]?.[0], v).toBeTruthy(); }
    expect(SALLES.filter(([, l]) => (l as readonly string[]).includes(mode))).toHaveLength(1);
    for (const k of Object.keys(e.rules.parse({}) as object)) expect(ruleLabel("grand-comptoir", k), k).not.toBe(k);
  });
});

/** Deux objets de textes ont les mêmes clés, à toute profondeur. */
function memes(a: unknown, b: unknown, ou = ""): void {
  expect(typeof b, ou).toBe(typeof a); if (!a || typeof a !== "object") { if (typeof a === "string") expect((b as string).length > 0, ou).toBe(a.length > 0); return; }
  expect(Object.keys(b as object).sort(), ou).toEqual(Object.keys(a).sort()); for (const [k, x] of Object.entries(a)) memes(x, (b as Record<string, unknown>)[k], `${ou}.${k}`);
}
const chaines = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(chaines) : []);
describe("les textes", () => {
  it("français et anglais ont les mêmes clés", () => memes(comptoirFr, comptoirEn satisfies ComptoirTexte));
  it("l'anglais ne garde pas de français, et rien ne sonne comme un casino ni un achat", () => {
    for (const x of chaines(comptoirEn)) expect(x).not.toMatch(/[éèêàçùô]|\b(le|les|une|des|tu|avec|réponse)\b/);
    for (const x of [...chaines(comptoirFr), ...chaines(comptoirEn), ...Object.values(MOTS_SCENE.fr), ...Object.values(MOTS_SCENE.en)]) { expect(x).not.toMatch(/casino|roulette|jackpot|poker|\bdés?\b à jouer|slot machine|€|\$|FCFA|euros?\b|dollars?\b/i); expect(x, x).not.toContain("—"); }
    expect(comptoirFr.jetons).toMatch(/ne s'achètent pas/);
  });
  it("les quinze modes sont là, partout", () => { const l = MODES.map(([m]) => m).sort(); expect(l).toHaveLength(15); expect([...MODES_COMPTOIR].sort()).toEqual(l); expect(Object.keys(comptoirFr.modes).sort()).toEqual(l); expect(Object.keys(comptoir.COMPTOIR_EN)).toHaveLength(16); });
  it("chaque refus d'une règle a sa phrase", () => {
    const dir = path.resolve(__dirname, "../../../packages/pedagogy/src/univers/grand-comptoir"), src = readdirSync(dir).map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n"), service = readFileSync(path.resolve(__dirname, "../src/server/univers/service.ts"), "utf8");
    const codes = new Set([...src.matchAll(/RuleError\(([^)]*)\)/g)].flatMap((m) => [...m[1]!.matchAll(/"([a-z-]+)"/g)].map((x) => x[1]!))); expect(codes.size).toBeGreaterThan(15);
    for (const c of codes) if (c !== "invalide") expect(c in REFUS_COMPTOIR || service.includes(`"${c}":`) || service.includes(`${c}: [`), c).toBe(true);
    const la = path.resolve(__dirname, "../src/server/univers"), autres = service + readdirSync(la).filter((f) => f.startsWith("refus-") && f !== "refus-comptoir.ts").map((f) => readFileSync(path.join(la, f), "utf8")).join("\n");
    for (const c of Object.keys(REFUS_COMPTOIR)) expect(new RegExp(`(^|[^a-z0-9-])"?${c}"?: \\[`, "m").test(autres), `phrase déjà prise par un autre univers : ${c}`).toBe(false);
    for (const c of Object.keys(REFUS_COMPTOIR)) expect(src.includes(`"${c}"`), `phrase sans usage : ${c}`).toBe(true);
  });
  it("les règles jouées ici sont bien celles du site", () => { for (const [m] of MODES) expect(ENGINES[`grand-comptoir/${m}`]).toBeTruthy(); expect(play(ENGINES["grand-comptoir/la-banque"]!, { seed: 2, seats: 6, skill: 0.7 }).turns).toBeGreaterThan(3); });
});
