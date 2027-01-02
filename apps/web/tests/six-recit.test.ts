/**
 * Six sur le Terrain sans serveur : des matchs entiers joués par les vraies règles, et à chaque échange ce que
 * l'élève lit (récit, tableau de score, cartes de choix), dans les deux langues. Aucun trou, aucun mot oublié.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, fighterOf, holdBack, six, type Ev } from "@p2/pedagogy";
import { MODES_SIX } from "@p2/game/src/six-sur-le-terrain/affiches";
import { MOTS_SCENE } from "@p2/game/src/six-sur-le-terrain/mots";
import { sixEn, sixFr, type SixTexte } from "@/i18n/six";
import { LocaleProvider } from "@/i18n/client";
import { ruleLabel } from "@/lib/regles-univers";
import { complet, neuf } from "@/components/univers/six-sur-le-terrain/choix";
import { Choisir } from "@/components/univers/six-sur-le-terrain/choisir";
import { etat, raconter, tableau } from "@/components/univers/six-sur-le-terrain/recit";
import { MURS, rateDe } from "@/components/univers/six-sur-le-terrain/murs";
import { REFUS_SIX } from "@/server/univers/refus-six";
import { TOPICS, enonces } from "../../../packages/pedagogy/tests/univers-sim";
import type { MatchView } from "@/server/univers/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
const LANGUES = [["fr", sixFr], ["en", sixEn]] as const, MODES = Object.entries(six.SIX_ENGINES).map(([k, e]) => [k.split("/")[1]!, e] as const);
const NOMS: Record<string, string> = { MATH: "Maths", HIST: "Histoire", PHYSICS: "Physique", CHEMISTRY: "Chimie", FR: "Français" };
/** À moi ou aux miens, ou jugé d'un mot : « Raté ». */
const A_MOI = { fr: /\b(tu|toi|te|ton|ta|tes|vous)\b|\bt'|^Raté/i, en: /\byou(r|rs)?\b|^Missed/i } as const;
const TROU = /undefined|NaN|\[object|\{[a-zA-Z]\}|Infinity|null/;
type E = (typeof MODES)[number][1];
const places = (e: E) => Math.max(e.seats.fill, e.room?.(1) ?? 1);
function vue(mode: string, e: E, variant: string, world: unknown, me: number | null, step: MatchView["step"], picks: MatchView["picks"] = []): MatchView {
  return { id: "x", version: 1, status: "PLAYING", universe: six.SIX, mode, modeName: mode, access: "LEVEL", code: null, host: false, levelName: null, variant, short: false, difficulty: 1, seconds: 0, teams: e.teams, split: "libre", max: 24, fill: 6, me, seats: Array.from({ length: places(e) }, (_, i) => { const f = fighterOf(i + 3); return { i, name: f.name, short: `Nom${i}`, look: f.look, me: i === me, team: e.teams ? i % 2 : 0, ready: false }; }), turn: 1, round: 1, rounds: 8, until: null, now: new Date(0).toISOString(), step, choice: null, question: null, copy: null, picks, signals: [], relayed: false, world, log: [], subjects: NOMS, end: null } as unknown as MatchView;
}
const panneau = (v: MatchView, c: ReturnType<typeof neuf>, lang: "fr" | "en") => renderToStaticMarkup(h(LocaleProvider, { locale: lang, children: h(Choisir, { v, c, set: () => {} }) })).replace(/<svg[\s\S]*?<\/svg>/g, "");
const texte = (html: string) => html.replace(/<[^>]+>/g, " ");
const debut = (e: E, seed: number, me: number, variant: string, short: boolean) => e.setup({ seed, seats: Array.from({ length: places(e) }, (_, i) => ({ bot: i !== me, skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: TOPICS, rules: e.rules.parse({}), difficulty: 1, variant, short, week: 1, ...(e.enonces ? { enonces: enonces(99) } : {}) } as never);
const qui = (e: E, me: number) => Array.from({ length: places(e) }, (_, i) => ({ student: i === me, real: i === me, team: e.teams ? i % 2 : 0 }));

describe.each(MODES)("%s", (mode, e) => {
  const vus = new Set<string>(), n = places(e);
  it.each([...e.variants])("%s : tout ce qui arrive se raconte, et chaque panneau se lit", (variant) => {
    for (let seed = 1; seed <= 16; seed++) {
      const r = new Rng(seed * 31), me = seed % Math.min(n, 4); let s = debut(e, seed, me, variant, seed % 2 === 0);
      for (let t = 0; t < 60; t++) {
        if (seed <= 4) for (const [lang, g] of LANGUES) {
          // ce que mes équipiers ont déjà choisi se voit, quand la règle le permet
          const autres = Array.from({ length: n }, (_, i) => i).filter((i) => i !== me && e.active(s, i) && e.shares?.(s, i, me)).slice(0, 3).map((i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(seed + i + t))) })), v = vue(mode, e, variant, e.view(s, me), me, "choose", autres);
          for (const x of [...etat(v, g), ...(tableau(v, g) ?? []).flatMap((q) => [q.nom, q.n])]) { expect(x).not.toMatch(TROU); expect(x.length, `${mode} ${lang}`).toBeGreaterThan(0); }
          if (e.active(s, me)) {
            const c = e.check(s, me, e.bot(s, me, new Rng(seed + t))); expect(complet(v, c as never), `${mode} ${JSON.stringify(c)}`).toBe(true);
            for (const x of [neuf(v), c as never]) { const m = panneau(v, x, lang); expect(texte(m)).not.toMatch(TROU); expect((m.match(/<button/g) ?? []).length, mode).toBeGreaterThan(0); } expect(panneau(v, c as never, lang)).toContain('aria-pressed="true"');
          }
          const w = vue(mode, e, variant, e.view(s, null), null, "watch"); expect([...etat(w, g), ...(tableau(w, g) ?? []).map((q) => `${q.nom}${q.n}`)].join(" ")).not.toMatch(TROU);
        }
        const coups = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), ok = !e.demand(s, i, c) || r.next() < (seed % 4 === 0 ? 0.3 : 0.72); return { seat: i, choice: c, score: ok ? 1 : 0.2, strength: ok ? 1 : 0.2 }; }), tenu = holdBack(e, s, coups, qui(e, me));
        const o = e.resolve(s, tenu.moves, r), faits = [...tenu.events, ...o.events] as Ev[]; s = o.state;
        for (const [lang, g] of LANGUES) for (const moi of [me, null]) {
          const v = vue(mode, e, variant, e.view(s, moi), moi, "wait");
          for (const x of faits) { vus.add(x.k); for (const p of raconter(v, [x], g)) { expect(p, `${lang} ${JSON.stringify(x)}`).not.toMatch(TROU); expect(p.trim().length).toBeGreaterThan(6); } }
          const tout = raconter(v, faits, g); expect(tout.length).toBeLessThanOrEqual(12);
        }
        if (o.outcome) { for (const [, g] of LANGUES) expect(g.fin.raisons[o.outcome.reason], o.outcome.reason).toBeTruthy(); break; }
      }
    }
  }, 60_000);
  it("chaque fait a sa phrase, la mienne dit « tu », et aucune n'est sans usage", () => {
    for (const [lang, g] of LANGUES) { for (const k of vus) { if (k === "retenue") continue; const p = g.faits[mode]?.[k]; expect(p, `${lang} ${mode} ${k}`).toBeTruthy(); if (typeof p !== "string") { expect(p![0], k).toMatch(A_MOI[lang]); expect(p![1]).not.toBe(p![0]); if (p![2]) expect(p![2], k).toMatch(/\b(tu|te|t'|ton|ta|you|your)\b|d'en face|en face/i); } } }
    for (const k of Object.keys(sixFr.faits[mode]!)) if (!["sans-conseil", "mur", "manche-nulle", "egalite", "zone-libre", "temps-mort"].includes(k)) expect(vus.has(k), `phrase jamais dite : ${mode} ${k}`).toBe(true);
  });
  it("même les faits rares se disent sans trou, pour moi, pour un autre et pour qui regarde", () => {
    const s = debut(e, 3, 0, e.variants[0]!, true);
    for (const [, g] of LANGUES) for (const k of Object.keys(g.faits[mode]!)) for (const moi of [0, 1, null]) for (const x of [{ k, s: 0, o: 1, t: 0, n: 2, x: "MATH" }, { k, s: 1, o: 0, t: 1, n: 1, x: "FR" }]) for (const p of raconter(vue(mode, e, e.variants[0]!, e.view(s, moi), moi, "wait"), [x], g)) expect(p, k).not.toMatch(TROU);
  });
  it("mon propre raté se lit en premier", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = new Rng(seed); let s = debut(e, seed, 0, e.variants[0]!, true);
      for (let t = 0; t < 12; t++) {
        if (!e.active(s, 0)) break;
        const coups = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((i) => ({ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: i ? 1 : 0, strength: i ? 1 : 0 })), pose = e.demand(s, 0, coups[0]!.choice), tenu = holdBack(e, s, coups, qui(e, 0)), o = e.resolve(s, tenu.moves, r); s = o.state;
        if (pose) { expect(o.events.some((x) => x.k === "rate" && x.s === 0), mode).toBe(true); expect(raconter(vue(mode, e, e.variants[0]!, e.view(s, 0), 0, "wait"), [...tenu.events, ...o.events] as Ev[], sixFr)[0]).toMatch(A_MOI.fr); }
        if (o.outcome) break;
      }
    }
  });
  it("a sa fiche, son écusson, son mur, la règle du raté, et des réglages nommés pour l'administration", () => {
    for (const [, g] of LANGUES) { const f = g.modes[mode]!; expect(f.steps).toHaveLength(3); for (const x of [f.short, f.brief, f.win, f.lose, ...f.steps, g.ecussons[mode]!, g.prep[rateDe(mode)]]) expect(x.length).toBeGreaterThan(8); for (const v of e.variants) expect(g.variantes[v]?.[0], v).toBeTruthy(); }
    expect(MURS.filter(([, l]) => (l as readonly string[]).includes(mode))).toHaveLength(1);
    for (const k of Object.keys(e.rules.parse({}) as object)) expect(ruleLabel(six.SIX, k), k).not.toBe(k);
  });
});

/** Deux objets de textes ont les mêmes clés, à toute profondeur. */
function memes(a: unknown, b: unknown, ou = ""): void {
  expect(typeof b, ou).toBe(typeof a); if (!a || typeof a !== "object") { if (typeof a === "string") expect((b as string).length > 0, ou).toBe(a.length > 0); return; }
  expect(Object.keys(b as object).sort(), ou).toEqual(Object.keys(a).sort()); for (const [k, x] of Object.entries(a)) memes(x, (b as Record<string, unknown>)[k], `${ou}.${k}`);
}
const chaines = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(chaines) : []);
describe("les textes", () => {
  it("français et anglais ont les mêmes clés", () => memes(sixFr, sixEn satisfies SixTexte));
  it("l'anglais ne garde pas de français ; aucun tiret long, aucun nom pris ailleurs", () => {
    for (const x of chaines(sixEn)) expect(x).not.toMatch(/[éèêàçùô]|\b(les|une|des|tu|avec|réponse)\b/);
    for (const x of [...chaines(sixFr), ...chaines(sixEn), ...Object.values(MOTS_SCENE.fr), ...Object.values(MOTS_SCENE.en)]) { expect(x).not.toMatch(/ha[iï]ky|karasuno|hinata|kageyama|volley-?ball club|€|\$|FCFA/i); expect(x, x).not.toContain("—"); }
  });
  it("entre élèves, rien que des phrases toutes prêtes", () => { expect(sixFr.jeu.signe).toHaveLength(6); expect(sixEn.jeu.signe).toHaveLength(6); const src = readdirSync(path.resolve(__dirname, "../src/components/univers/six-sur-le-terrain")).map((f) => readFileSync(path.resolve(__dirname, "../src/components/univers/six-sur-le-terrain", f), "utf8")).join("\n"); expect(src).not.toMatch(/<textarea|type="text"|contentEditable/); });
  it("les quinze modes sont là, partout", () => { const l = MODES.map(([m]) => m).sort(); expect(l).toHaveLength(15); expect([...MODES_SIX].sort()).toEqual(l); expect(Object.keys(sixFr.modes).sort()).toEqual(l); expect(Object.keys(six.SIX_EN)).toHaveLength(16); for (const [m] of MODES) expect(ENGINES[`${six.SIX}/${m}`]).toBeTruthy(); });
  it("chaque refus d'une règle a sa phrase", () => {
    const dir = path.resolve(__dirname, "../../../packages/pedagogy/src/univers/six-sur-le-terrain"), src = readdirSync(dir).map((f) => readFileSync(path.join(dir, f), "utf8")).join("\n"), service = readFileSync(path.resolve(__dirname, "../src/server/univers/service.ts"), "utf8") + readFileSync(path.resolve(__dirname, "../src/server/univers/enonces.ts"), "utf8");
    const codes = new Set([...src.matchAll(/RuleError\(([^)]*)\)/g)].flatMap((m) => [...m[1]!.matchAll(/"([a-z-]+)"/g)].map((x) => x[1]!))); expect(codes.size).toBeGreaterThan(12);
    for (const c of codes) if (c !== "invalide") expect(c in REFUS_SIX || service.includes(`"${c}":`) || service.includes(`${c}: [`), c).toBe(true);
    for (const c of Object.keys(REFUS_SIX)) expect(src.includes(`"${c}"`) || service.includes(`"${c}"`), `phrase sans usage : ${c}`).toBe(true);
  });
});
