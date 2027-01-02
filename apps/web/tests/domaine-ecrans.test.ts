/** Les écrans du Domaine, sans base ni navigateur : tout ce qu'ils proposent est accepté par le moteur, et rien ne manque à l'affichage. */
import { createElement as h, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ENGINES, Rng, botScore, botSkill, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { LocaleProvider } from "@/i18n/client";
import { Choices, complete, forced, type Draft } from "@/components/univers/domaine/choices";
import { Finish } from "@/components/univers/domaine/finish";
import { Depart, Lobby } from "@/components/univers/domaine/lobby";
import { LEVIERS } from "@/components/univers/domaine/couleurs";
import { HEURES } from "@/components/univers/domaine/heures";
import { narrate } from "@/components/univers/domaine/narration";
import { domaineEn, domaineFr } from "@/i18n/domaine";
import { finTaupe } from "@/i18n/domaine-taupe";
import type { MatchView } from "@/server/univers/service";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
const F = "domaine", MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${F}/`)).map((k) => k.split("/")[1]!), CODES = ["MATH", "FRENCH", "SCIENCE", "HISTORY", "ENGLISH", "CIVICS"];
const topics: Topic[] = CODES.flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Leçon ${k}`, shapes: ["calculer"] as never })));
type Opt = { choice: Draft; off?: boolean; label: string; key: string };
/** Toutes les touches proposées, lues dans l'arbre que rend le panneau. Les panneaux sont de simples fonctions : on les déplie. */
function options(node: ReactNode, found: Opt[] = []): Opt[] {
  if (Array.isArray(node)) for (const n of node) options(n as ReactNode, found);
  else if (isValidElement(node)) { const p = (node as ReactElement<{ list?: Opt[]; children?: ReactNode }>).props; if (Array.isArray(p.list)) found.push(...p.list); else if (typeof node.type === "function") options((node.type as (x: object) => ReactNode)(p), found); options(p.children, found); }
  return found;
}
const page = (locale: "fr" | "en", el: ReactElement) => renderToStaticMarkup(h(LocaleProvider, { locale, children: el }));
const clean = (html: string, where: string) => { const x = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " "); expect(x, where).not.toMatch(/undefined|NaN|\[object/); expect(x.trim().length, where).toBeGreaterThan(20); };

describe.each(MODES)("%s", (mode) => {
  const e = ENGINES[`${F}/${mode}`]!;
  it.each(e.variants.flatMap((v) => [1, 2, 3].map((g) => [v, g] as const)))("%s, partie %i : chaque touche est jouable, chaque écran se lit en deux langues", (variant, game) => {
    const n = [1, 4, 9][game - 1]!, r = new Rng(game * 101), people = Array.from({ length: Math.max(n, e.seats.min, e.teams ? 2 : 1) }, (_, i) => ({ ...fighterOf(game * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
    let s: unknown = e.setup({ seed: game, seats: people.map((p) => ({ bot: false, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: game === 1, week: 0 }), outcome: ReturnType<typeof e.resolve>["outcome"] = null; const said = new Set<string>();
    const seats = people.map((p, i) => ({ i, name: p.name, short: shortName(p.name), look: p.look, team: p.team, me: i === 0, ready: false }));
    const view = (extra: object = {}) => ({ id: "x", mode, modeName: mode, universe: F, access: "SOLO", me: 0, seats, teams: e.teams, turn: 1, world: e.view(s, 0), log: [], subjects: Object.fromEntries(CODES.map((c) => [c, `Matière ${c}`])), signals: [], picks: [], choice: null, status: "PLAYING", step: "choose", variant, end: null, code: null, until: null, host: true, split: "libre", ...extra }) as unknown as MatchView;
    for (const l of ["fr", "en"] as const) { clean(page(l, h(Lobby, { v: view({ status: "LOBBY", world: null }), busy: false, onStart() {}, onLeave() {}, onEnd() {} })), "salon"); clean(page(l, h(Depart, { v: view(), onDone() {} })), "départ"); }
    for (let t = 0; t < 60 && !outcome; t++) {
      if (e.active(s, 0)) {
        const v = view(), shown: Opt[] = [];
        const Probe = ({ d }: { d: Draft }) => { const tree = Choices({ v, d, set() {} }); shown.push(...options(tree)); return tree; };
        clean(page("fr", h(Probe, { d: forced(v) })), `${mode} ${t}`);
        const usable = shown.filter((o) => !o.off), closed = shown.filter((o) => o.off); expect(usable.length + (forced(v) ? 1 : 0), `aucun choix, manche ${t}`).toBeGreaterThan(0); expect(new Set(shown.filter((o) => o.choice).map((o) => JSON.stringify(o.choice))).size).toBe(shown.filter((o) => o.choice).length);
        for (const o of usable) if (complete(v, o.choice)) expect(() => e.check(s, 0, o.choice), o.label).not.toThrow();
        for (const o of closed) expect(() => e.check(s, 0, o.choice), `${o.label} devrait être fermé`).toThrow();
        // chaque choix visé s'explique, en deux langues ; ce qu'un guerrier choisirait est aussi proposé à l'élève
        for (const o of usable.slice(0, 12)) for (const l of ["fr", "en"] as const) clean(page(l, h(Probe, { d: o.choice })), `${mode} ${o.label}`);
      }
      const moves = people.map((p, i) => ({ p, i })).filter(({ i }) => e.active(s, i)).map(({ p, i }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }), before = e.view(s, 0), z = e.resolve(s, moves, r); s = z.state; outcome = z.outcome;
      // le récit de la manche se lit en deux langues, sans trou ni nom de code
      const log = z.events.filter((x) => !x.to || x.to.includes(0)).map(({ to: _to, ...x }) => x); for (const t of [domaineFr, domaineEn]) for (const x of narrate(view({ world: e.view(s, 0) }), log, t, before)) { expect(x, `${mode} : ${x}`).not.toMatch(/undefined|NaN|\[object|^\s*$| {2}|(^|[ :,])-1/); said.add(x); }
    }
    expect(outcome).not.toBeNull(); expect(said.size).toBeGreaterThan(5); const o = outcome!;
    for (const mine of [true, false]) for (const l of ["fr", "en"] as const) clean(page(l, h(Finish, { v: view({ status: "FINISHED", end: { won: o.won, mine, reason: o.reason, stars: mine ? 2 : 0, xp: 40, merit: { gained: 30, points: 120 }, results: o.results, review: [{ skill: "Une notion", subject: "Maths", right: 1, asked: 2, href: "/x" }] } }) })), "fin");
    if (mode === "la-taupe") { const world = e.view(s, 0) as { agents: { mole: boolean | null; shown: boolean }[] }; for (const shown of [true, false]) { const moi = { ...world, agents: world.agents.map((x, j) => ({ ...x, mole: j === 0, shown: j === 0 && shown })) }; expect(page("fr", h(Finish, { v: view({ world: moi as never, status: "FINISHED", end: { won: o.won, mine: false, reason: o.reason, stars: 0, xp: 4, merit: { gained: 3, points: 12 }, results: o.results, review: [] } }) })).replace(/&#x27;/g, "'")).toMatch(shown ? /c'était toi.*le conseil t'a démasqué/s : /c'était toi.*personne ne t'a démasqué/s); } }
  });
});

it("chaque fait que les moteurs savent raconter a sa phrase, dans les deux langues", () => {
  const missing = new Set<string>();
  for (const mode of MODES) { const e = ENGINES[`${F}/${mode}`]!; for (const variant of e.variants) for (let seed = 1; seed <= 12; seed++) {
    const n = Math.max(6, e.seats.min), r = new Rng(seed), skill = seed % 3 ? 0.8 : 0.3; let s: unknown = e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 2, skill, team: 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: seed % 2 === 0, week: seed });
    for (let t = 0; t < 60; t++) { const z = e.resolve(s, Array.from({ length: n }, (_, i) => i).filter((i) => e.active(s, i)).map((seat) => { const choice = e.check(s, seat, e.bot(s, seat, r)), ok = e.demand(s, seat, choice) === null || r.next() < skill ? 1 : 0; return { seat, choice, score: ok, strength: ok }; }), r); s = z.state; for (const x of [...z.events, { k: "retenue" }]) for (const d of [domaineFr, domaineEn]) if (!d.ev[mode]?.[x.k] && !d.ev._![x.k]) missing.add(`${mode}/${x.k}`); if (z.outcome) { for (const d of [domaineFr, domaineEn]) if (!d.reasons[z.outcome.reason]) missing.add(z.outcome.reason); break; } }
  } }
  expect([...missing]).toEqual([]);
});
it("les quinze modes ont leur heure, et les leviers du panneau ont les couleurs de la scène", async () => {
  expect(HEURES.flatMap((x) => x.modes).sort()).toEqual([...MODES].sort()); expect(MODES).toHaveLength(15);
  const { readFileSync } = await import("node:fs"), src = readFileSync(new URL("../../../packages/game/src/domaine/toits.ts", import.meta.url), "utf8"); for (const l of LEVIERS) expect(src).toContain(`{ teinte: "${l.teinte}", signe: "${l.signe}" }`);
});
it("La Taupe : le bilan dit qui a voté contre l'élève, et ce que chacun savait ; une taupe démasquée a encore une touche à elle", () => {
  const e = ENGINES[`${F}/la-taupe`]!, n = 6, seed = Array.from({ length: 60 }, (_, i) => i + 1).find((k) => (e.setup({ seed: k, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 0, skill: 0.7, team: 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant: "une", short: true, week: 0 }) as { agents: { mole: boolean }[] }).agents[0]!.mole)!;
  let s: unknown = e.setup({ seed, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 0, skill: 0.7, team: 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant: "une", short: true, week: 0 }), out: ReturnType<typeof e.resolve>["outcome"] = null;
  const seats = Array.from({ length: n }, (_, i) => ({ i, name: `Nom${i}`, short: `Nom${i}`, look: fighterOf(i).look, team: 0, me: i === 0, ready: false })), view = (extra: object = {}) => ({ id: "x", mode: "la-taupe", modeName: "La Taupe", universe: F, access: "SOLO", me: 0, seats, teams: 0, turn: 1, world: e.view(s, 0), log: [], subjects: {}, signals: [], picks: [], choice: null, status: "PLAYING", step: "choose", variant: "une", end: null, ...extra }) as unknown as MatchView;
  const turn = (c: Record<number, unknown>) => { const x = e.resolve(s, Object.entries(c).map(([i, k]) => ({ seat: Number(i), choice: e.check(s, Number(i), k), score: 1, strength: 1 })), new Rng(1)); s = x.state; out = x.outcome; }, text = (l: "fr" | "en", el: ReactElement) => page(l, el).replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").replace(/ ([.:])/g, "$1");
  turn({ 0: { renseigner: 0 }, 1: { surveiller: 0 }, 2: { creuser: 0 } }); expect(text("fr", h(Choices, { v: view(), d: null, set() {} }))).toContain("ne t'écoute pas deux manches de suite"); turn({}); turn({ 0: { renseigner: 1 } }); turn({ 1: { vote: 0 }, 2: { vote: 0 }, 3: { vote: 0 }, 4: { vote: 2 }, 5: { vote: null }, 0: { vote: 2 } });
  const after = text("fr", h(Choices, { v: view(), d: { renseigner: 1 }, set() {} })); expect(after).toContain("Ralentir une galerie"); expect(after).not.toContain("Prévenir le gardien"); while (!out) turn({});
  const end = { won: true, mine: true, reason: "tunnel-scelle", stars: 1, xp: 1, merit: { gained: 1, points: 1 }, results: (out as unknown as { results: object[] }).results, review: [] }, fr = text("fr", h(Finish, { v: view({ status: "FINISHED", end }) })), en = text("en", h(Finish, { v: view({ status: "FINISHED", end }) }));
  for (const x of ["Les conseils", "Tu as reçu 3 voix en 1 conseil.", "Après la manche 3", "Le conseil t'a trouvé.", "Nom1, Nom2 et Nom3 contre toi. Tu étais dans 2 galeries scellées sur 2. Nom1 avait vu la taupe renseigner.", "Toi et Nom4 contre Nom2. Présence dans 1 galerie scellée sur 2.", "Nom5 sans avis.", "Le tunnel n'est pas fini: tu as bien joué.", "La taupe, c'était toi"]) expect(fr).toContain(x);
  for (const x of ["The councils", "You got 3 votes over 1 council.", "Nom1, Nom2 and Nom3 against you. You were in 2 of 2 sealed galleries.", "Nom5 undecided.", "The tunnel isn't finished: you played it well."]) expect(en).toContain(x);
  // un mineur lit la même fin du point de vue du groupe, et la taupe s'accorde
  const other = text("fr", h(Finish, { v: view({ me: 1, world: e.view(s, 1), status: "FINISHED", end }) })); expect(other).toContain("la taupe a bien travaillé"); expect(other).toContain("la taupe, démasquée"); expect(other).not.toContain("tu as bien joué");
  expect([finTaupe("fr", "tunnel-fini", { mole: true, moles: 1 }), finTaupe("fr", "tunnel-fini", { mole: true, moles: 2 }), finTaupe("en", "tunnel-scelle", { mole: true, moles: 2 }), finTaupe("fr", "tunnel-fini", { mole: false, moles: 1 })].map((x) => x?.replace(/\u00a0/g, " ") ?? null)).toEqual(["Le tunnel va jusqu'au bout : le groupe t'a échappé.", "Le tunnel va jusqu'au bout : le groupe vous a échappé.", "The tunnel isn't finished: you both played it well.", null]);
});
