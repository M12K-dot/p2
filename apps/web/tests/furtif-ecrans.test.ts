/**
 * Les écrans des neuf derniers modes de La Classe Furtive, sans navigateur ni base : des parties entières,
 * et à chaque manche le panneau d'ordre, le récit et l'état sont écrits, dans les deux langues, sans trou.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Rng, botScore, botSkill, engineOf, fighterOf, holdBack, shortName, type Topic } from "@p2/pedagogy";
import { LocaleProvider } from "@/i18n/client";
import { neufEn, neufFr } from "@/i18n/furtif-neuf";
import { universEn, universFr } from "@/i18n/univers";
import { PIECE, VIGNETTE } from "@/components/univers/furtif/art";
import { Choices, complete, merge, type Draft } from "@/components/univers/furtif/choices";
import { AfterNeuf } from "@/components/univers/furtif/fin-neuf";
import { hud, narrate } from "@/components/univers/furtif/narration";
import { ruleLabel } from "@/lib/regles-univers";
import type { MatchView } from "@/server/univers/service";

const NEUF = ["la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"] as const;
const subjects = { MATH: "Mathématiques", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Éducation civique" };
const topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Leçon ${k}`, shapes: ["calculer"] })));
const LANGS = [["fr", universFr.f], ["en", universEn.f]] as const, HOLE = /undefined|NaN|\[object|null/;
describe.each(NEUF)("%s", (mode) => {
  const e = engineOf("classe-furtive", mode)!;
  it("fiche, vignette, pièce, variantes et réglages ont leurs mots dans les deux langues", () => {
    for (const t of [universFr.f, universEn.f]) {
      expect(t.modes[mode]!.steps).toHaveLength(3); expect(t.file.item[mode]).toBeTruthy();
      for (const v of e.variants) expect(t.variants[v]!.every(Boolean)).toBe(true);
    }
    expect(VIGNETTE[mode]).toMatch(/^<svg/); expect(PIECE[mode]).toMatch(/^<svg/);
    for (const k of Object.keys(e.rules.parse({}) as object)) expect(ruleLabel("classe-furtive", k), k).not.toBe(k);
    expect(universFr.f.modes[mode]!.brief).not.toBe(universEn.f.modes[mode]!.brief);
  });
  it("des parties entières : panneau, récit, état et fin, sans un mot manquant ; ce que la scène touche est un choix valable", () => {
    const seen = new Set<string>();
    for (const [run, variant] of [...e.variants, ...e.variants, ...e.variants].entries()) {
      const r = new Rng(run + 11), n = Math.max(e.seats.min, e.seats.fill), sure = run % 3, who = Array.from({ length: n }, (_, i) => ({ student: i < 2, real: i < 2, team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
      let s = e.setup({ seed: run + 5, seats: who.map((w) => ({ bot: !w.student, skill: w.skill, team: w.team })), topics, rules: e.rules.parse({}), difficulty: 2, variant, short: run % 2 === 0, week: run }), over = false;
      const shown = (step: MatchView["step"]): MatchView => ({ mode, me: 0, world: JSON.parse(JSON.stringify(e.view(s, 0))), subjects, step, teams: e.teams, seats: who.map((w, i) => { const f = fighterOf(run * 31 + i * 977); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === 0, team: w.team, ready: false }; }) }) as unknown as MatchView;
      for (let k = 0; k < 40 && !over; k++) {
        const v = shown("choose"), choice = e.active(s, 0) ? (e.check(s, 0, e.bot(s, 0, r)) as Draft) : null;
        for (const [locale, t] of LANGS) {
          for (const d of [null, choice]) { const html = renderToStaticMarkup(createElement(LocaleProvider, { locale, children: createElement(Choices, { v, d, set: () => {} }) })); expect(html, `${mode} ${JSON.stringify(d)}`).not.toMatch(HOLE); }
          for (const x of hud(v, t)) expect(x).not.toMatch(HOLE);
        }
        if (choice) { expect(complete(v, choice)).toBe(true); const kept = merge(v, null, choice); expect(() => e.check(s, 0, kept)).not.toThrow(); }
        const moves = who.flatMap((w, i) => { if (!e.active(s, i)) return []; const c = e.check(s, i, i ? e.bot(s, i, r) : choice), d = e.demand(s, i, c), score = !d ? 1 : w.student ? (sure === 0 ? 1 : sure === 1 ? 0 : +(r.next() < 0.6)) : botScore(w.skill, d.difficulty, r); return [{ seat: i, choice: c, score, strength: score }]; });
        const held = holdBack(e, s, moves, who), o = e.resolve(s, held.moves, r); s = o.state; over = !!o.outcome;
        const ev = [...held.events, ...o.events].filter((x) => !x.to || x.to.includes(0)), after = shown("wait");
        for (const [locale, t] of LANGS) {
          const lines = narrate(after, ev as never, t); for (const x of lines) expect(x, `${mode} ${JSON.stringify(ev)}`).not.toMatch(HOLE);
          if (sure === 1 && ev.some((x) => x.k === "rate" && x.s === 0)) expect(lines).toContain(t.neuf.ev.missOwn);
          if (over) { expect(t.end.reasons[o.outcome!.reason], o.outcome!.reason).toBeTruthy(); expect(renderToStaticMarkup(createElement(LocaleProvider, { locale, children: createElement(AfterNeuf, { v: after }) }))).not.toMatch(HOLE); }
        }
        ev.forEach((x) => seen.add(x.k));
      }
      expect(over).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(5);
  });
});
it("les deux langues ont les mêmes clés", () => {
  const keys = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, x]) => (x && typeof x === "object" && !Array.isArray(x) ? keys(x, `${p}${k}.`) : [`${p}${k}${Array.isArray(x) ? x.length : ""}`]));
  expect(keys(neufEn)).toEqual(keys(neufFr));
});
