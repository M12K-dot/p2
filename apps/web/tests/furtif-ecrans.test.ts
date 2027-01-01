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
import { AfterNeuf, hiddenEnd, trail } from "@/components/univers/furtif/fin-neuf";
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
describe("Élève Traître : l'élève est le traître", () => {
  const e = engineOf("classe-furtive", "eleve-traitre")!;
  const finished = (hit: boolean) => {
    for (let seed = 1; ; seed++) {
      const r = new Rng(seed), n = 6, who = Array.from({ length: n }, (_, i) => ({ student: i === 0, real: i === 0, team: 0 }));
      let s = e.setup({ seed, seats: who.map((w) => ({ bot: !w.student, skill: 0.7, team: 0 })), topics, rules: e.rules.parse({}), difficulty: 2, variant: "solitaire", short: false, week: 1 }), end: { reason: string; results: { won: boolean }[] } | null = null;
      if (!(s as { agents: { traitor: boolean }[] }).agents[0]!.traitor) continue;
      while (!end) {
        const open = s as { round: number; work: number; agents: { caught: boolean }[] }, before = e.view(s, 1) as { acts: unknown[] }; expect(before.acts).toEqual([]);
        const moves = who.map((_, i) => { const c = e.check(s, i, i === 0 && open.round % (open.work + 1) && !open.agents[0]!.caught ? { at: 0, sab: true } : e.bot(s, i, r)), score = e.demand(s, i, c) ? (i ? +(r.next() < 0.8) : +hit) : 1; return { seat: i, choice: c, score, strength: score }; }), o = e.resolve(s, moves, r);
        s = o.state; end = o.outcome;
      }
      const v = { mode: "eleve-traitre", me: 0, world: JSON.parse(JSON.stringify(e.view(s, 0))), subjects, teams: 0, seats: who.map((_, i) => { const f = fighterOf(i * 977 + 3); return { i, name: f.name, short: shortName(f.name), look: f.look, me: i === 0, team: 0, ready: false }; }), end: { reason: end.reason, mine: end.results[0]!.won } } as unknown as MatchView;
      return v;
    }
  };
  it("le bilan lui dit « c'était toi », liste ses sabotages et qui a voté contre lui", () => {
    const v = finished(true), name = v.seats[0]!.short, w = v.world as { acts: unknown[] };
    for (const [locale, t] of LANGS) {
      const html = renderToStaticMarkup(createElement(LocaleProvider, { locale, children: createElement(AfterNeuf, { v }) })).replaceAll("&#x27;", "'"), lines = trail(v, t, 0);
      expect(html).toContain(t.neuf.end.traitorYou(name)); expect(w.acts.length).toBeGreaterThan(0); expect(lines.length).toBeGreaterThan(w.acts.length);
      for (const x of lines) { expect(x).not.toMatch(HOLE); expect(html).toContain(x); }
      const h = hiddenEnd(v, t)!; expect(h.title).not.toBe(t.end.win); expect(h.why).toBeTruthy();
    }
  });
  it("sans sabotage réussi, le bilan le dit ; le récit nomme l'élève par « toi »", () => {
    const v = finished(false); expect(trail(v, universFr.f, 0)[0]).toBe(neufFr.end.noSab);
    expect(narrate(v, [{ k: "demasque", s: 0, n: 3 }] as never, universFr.f)[0]).toContain(`${v.seats[0]!.short} (toi)`);
    expect(narrate(v, [{ k: "voix", s: 1, o: 0 }] as never, universEn.f)[0]).toContain("(you)");
  });
});
it("les deux langues ont les mêmes clés", () => {
  const keys = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, x]) => (x && typeof x === "object" && !Array.isArray(x) ? keys(x, `${p}${k}.`) : [`${p}${k}${Array.isArray(x) ? x.length : ""}`]));
  expect(keys(neufEn)).toEqual(keys(neufFr));
});
