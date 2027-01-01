/** Les écrans de L'Âge de l'Étincelle, sans base ni navigateur : tout ce qu'ils proposent est accepté par le moteur, et rien ne manque à l'affichage. */
import { createElement as h, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, botScore, botSkill, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { LocaleProvider } from "@/i18n/client";
import { Choices, complete, forced, merge, type Draft } from "@/components/univers/age-de-l-etincelle/choices";
import { Finish } from "@/components/univers/age-de-l-etincelle/finish";
import { Depart, Lobby } from "@/components/univers/age-de-l-etincelle/lobby";
import type { MatchView } from "@/server/univers/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
const F = "age-de-l-etincelle", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!), CODES = ["MATH", "FRENCH", "SCIENCE", "HISTORY", "ENGLISH", "CIVICS"];
const topics: Topic[] = CODES.flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Leçon ${k}`, shapes: ["calculer"] as never })));
type Opt = { choice: Draft; off?: boolean; label: string; key: string };
/** Toutes les touches proposées, lues dans l'arbre que rend le panneau. */
function options(node: ReactNode, found: Opt[] = []): Opt[] {
  if (Array.isArray(node)) for (const n of node) options(n as ReactNode, found);
  else if (isValidElement(node)) { const p = (node as ReactElement<{ list?: Opt[]; children?: ReactNode }>).props; if (Array.isArray(p.list)) found.push(...p.list); options(p.children, found); }
  return found;
}
const page = (locale: "fr" | "en", el: ReactElement) => renderToStaticMarkup(h(LocaleProvider, { locale, children: el }));
const clean = (html: string, where: string) => { const x = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " "); expect(x, where).not.toMatch(/undefined|NaN|\[object/); expect(x.trim().length, where).toBeGreaterThan(20); };

describe.each(MODES)("%s", (mode) => {
  const e = ENGINES[`${F}/${mode}`]!;
  it.each(e.variants.flatMap((v) => [1, 2, 3].map((g) => [v, g] as const)))("%s, partie %i : chaque touche est jouable, chaque écran se lit en deux langues", (variant, game) => {
    const n = [1, 4, 9][game - 1]!, r = new Rng(game * 101), people = Array.from({ length: Math.max(n, e.seats.min, e.teams ? 2 : 1) }, (_, i) => ({ ...fighterOf(game * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
    let s: unknown = e.setup({ seed: game, seats: people.map((p) => ({ bot: false, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: game === 1, week: 0 }), outcome: ReturnType<typeof e.resolve>["outcome"] = null;
    const seats = people.map((p, i) => ({ i, name: p.name, short: shortName(p.name), look: p.look, team: p.team, me: i === 0, ready: false }));
    const view = (extra: object = {}) => ({ id: "x", mode, modeName: mode, universe: F, access: "SOLO", me: 0, seats, teams: e.teams, turn: 1, world: e.view(s, 0), log: [], subjects: Object.fromEntries(CODES.map((c) => [c, `Matière ${c}`])), signals: [], picks: [], choice: null, status: "PLAYING", step: "choose", variant, end: null, code: null, until: null, host: true, split: "libre", ...extra }) as unknown as MatchView;
    for (const l of ["fr", "en"] as const) { clean(page(l, h(Lobby, { v: view({ status: "LOBBY", world: null }), busy: false, onStart() {}, onSwitch() {}, onLeave() {}, onEnd() {} })), "salon"); clean(page(l, h(Depart, { v: view(), onDone() {} })), "départ"); }
    for (let t = 0; t < 60 && !outcome; t++) {
      if (e.active(s, 0)) {
        const v = view(), shown: Opt[] = [];
        const Probe = ({ d }: { d: Draft }) => { const tree = Choices({ v, d, set() {} }); shown.push(...options(tree)); return tree; };
        clean(page("fr", h(Probe, { d: forced(v) })), `${mode} ${t}`);
        const usable = shown.filter((o) => !o.off), closed = shown.filter((o) => o.off); expect(usable.length + (forced(v) ? 1 : 0), `aucun choix, manche ${t}`).toBeGreaterThan(0); expect(new Set(shown.map((o) => o.key)).size).toBe(shown.length);
        for (const o of usable) if (complete(v, o.choice)) expect(() => e.check(s, 0, o.choice), o.label).not.toThrow();
        for (const o of closed) expect(() => e.check(s, 0, o.choice), `${o.label} devrait être fermé`).toThrow();
        // chaque choix visé s'explique, en deux langues ; ce qu'un guerrier choisirait est aussi proposé à l'élève
        for (const o of usable.slice(0, 12)) for (const l of ["fr", "en"] as const) clean(page(l, h(Probe, { d: merge(v, forced(v), o.choice) })), `${mode} ${o.label}`);
      }
      const moves = people.map((p, i) => ({ p, i })).filter(({ i }) => e.active(s, i)).map(({ p, i }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }), z = e.resolve(s, moves, r); s = z.state; outcome = z.outcome;
    }
    expect(outcome).not.toBeNull(); const o = outcome!;
    for (const mine of [true, false]) for (const l of ["fr", "en"] as const) clean(page(l, h(Finish, { v: view({ status: "FINISHED", end: { won: o.won, mine, reason: o.reason, stars: mine ? 2 : 0, xp: 40, merit: { gained: 30, points: 120 }, results: o.results, review: [{ skill: "Une notion", subject: "Maths", right: 1, asked: 2, href: "/x" }] } }) })), "fin");
  });
});
