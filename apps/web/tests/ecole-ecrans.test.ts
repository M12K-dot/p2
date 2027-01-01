/** Les écrans du Lycée Sang-Froid, sans base ni navigateur : on touche chaque panneau comme un élève, et tout ce qu'il laisse valider est accepté par le moteur. */
import { act, createElement as h, useState, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ECOLE_MODES, ENGINES, Rng, UNIVERSES, botScore, botSkill, fighterOf, shortName, type Ev } from "@p2/pedagogy";
import type { MatchView } from "@/server/univers/service";
import { FACTS, TOPICS } from "../../../packages/pedagogy/tests/univers-sim";
import { installDom, dispatch, type MiniNode } from "./mini-dom";

/** Un mot demandé et absent, ou un trou laissé vide, se note ici : rien ne doit manquer à l'écran. */
const manque = new Set<string>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {}, prefetch() {} }) }));
vi.mock("next/link", () => ({ default: ({ children, href, className }: { children: never; href: string; className?: string }) => h("a", { href, className }, children) }));
vi.mock("@/app/actions/univers", () => ({ createMatchAction: vi.fn(), rematchAction: vi.fn() }));
vi.mock("@/i18n/ecole", async (orig) => { const m = await orig<typeof import("@/i18n/ecole")>(); return { ...m, mets: (p: string, o: Record<string, string | number>) => p.replace(/\{(\w+)\}/g, (_, k: string) => { if (o[k] === undefined || (o[k] === "" && !/emporte la main|takes the hand/.test(p))) manque.add(`trou {${k}} dans « ${p} »`); return String(o[k] ?? ""); }) }; });
const garde = (o: object, chemin: string): never => new Proxy(o, { get(t, k) { const x = (t as Record<string | symbol, unknown>)[k]; if (typeof k !== "string" || Array.isArray(t)) return x; if (x === undefined) manque.add(`${chemin}.${k}`); return x && typeof x === "object" ? garde(x, `${chemin}.${k}`) : x; } }) as never;
let langue: "fr" | "en" = "fr";
vi.mock("@/i18n/ecole-client", () => ({ useE: () => textes(langue) }));

const { doc, body } = installDom();
Object.defineProperty(Object.getPrototypeOf(doc), "options", { get(this: MiniNode) { return this.all((x) => x.nodeName === "OPTION"); } });
const { createRoot } = await import("react-dom/client");
const { LocaleProvider } = await import("@/i18n/client");
const { ecoleFr, ecoleEn } = await import("@/i18n/ecole");
const { Choices } = await import("@/components/univers/ecole-des-jeux/choices");
const { complete, debut } = await import("@/components/univers/ecole-des-jeux/choix");
const { Finish } = await import("@/components/univers/ecole-des-jeux/finish");
const { Lobby } = await import("@/components/univers/ecole-des-jeux/lobby");
const { etat, raconter, releveDe } = await import("@/components/univers/ecole-des-jeux/narration");
/** Les tables où un mot absent est un oubli. Ailleurs, l'absence est prévue : on se rabat sur un mot plus général. */
const SURS = ["mots", "a", "hud", "lots", "membres", "duels", "etapes", "prix", "objectifs", "partages", "postures", "lois", "contraintes", "avantages", "avantagesNom", "play", "lobby", "compte"];
const cache = new Map<string, typeof ecoleFr>();
const textes = (l: "fr" | "en") => { if (!cache.has(l)) { const t = l === "fr" ? ecoleFr : ecoleEn; cache.set(l, { ...t, ...Object.fromEntries(SURS.flatMap((k) => { const x = (t as unknown as Record<string, unknown>)[k]; return x && typeof x === "object" ? [[k, garde(x, `${l}.${k}`)]] : []; })) }); } return cache.get(l)!; };

const E = "ecole-des-jeux", N: Record<string, number> = { MATH: 1, HIST: 1, PHYSICS: 1, CHEMISTRY: 1, FR: 1 };
const page = (l: "fr" | "en", el: ReactElement) => { langue = l; const x = renderToStaticMarkup(h(LocaleProvider, { locale: l, children: el })); langue = "fr"; return x; };
const propre = (html: string, where: string) => { const x = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " "); expect(x, where).not.toMatch(/undefined|NaN|\[object|\{\w+\}|\((s|x|es)\)/); expect(x.trim().length, where).toBeGreaterThan(15); };
/** Faits que la scène montre et que le récit tait, exprès. */
const TUS = new Set(["la-table-des-engagements bourse"]);
const muets = new Set<string>(), raisons = new Set<string>();

describe.each(ECOLE_MODES)("%s", (mode) => {
  const e = ENGINES[`${E}/${mode}`]!;
  it.each(e.variants.flatMap((v) => [1, 2].map((g) => [v, g] as const)))("%s, partie %i : toucher au hasard finit toujours par un coup jouable, et chaque écran se lit", async (variant, game) => {
    const n = Math.max(e.seats.min, Math.min(e.seats.max, [e.seats.fill, 9][game - 1]!)), r = new Rng(game * 101 + variant.length), gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(game * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
    const rules = e.rules.parse({}), facts = e.facts?.({ seats: n, short: game === 1, rules }) ?? 0;
    let s: unknown = e.setup({ seed: game, seats: gens.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics: TOPICS, rules, difficulty: 1, variant, short: game === 1, week: 0, facts: FACTS.slice(0, Math.max(facts, 1)) } as never), outcome: ReturnType<typeof e.resolve>["outcome"] = null;
    const seats = gens.map((p, i) => ({ i, name: p.name, short: shortName(p.name), look: p.look, team: p.team, me: i === 0, ready: false }));
    const vue = (extra: object = {}) => ({ id: "x", version: 1, mode, modeName: mode, universe: E, access: "LEVEL", me: 0, seats, teams: e.teams, turn: 1, round: 1, rounds: 5, max: e.seats.max, fill: e.seats.fill, difficulty: 1, seconds: 150, variant, short: false, split: "libre", code: null, host: true, levelName: "CM2", world: e.view(s, 0), log: [], subjects: Object.fromEntries(Object.keys(N).map((c) => [c, `Matière ${c}`])), signals: [], picks: [], choice: null, status: "PLAYING", step: "choose", until: null, now: new Date().toISOString(), end: null, watchers: 0, watchable: true, tuned: {}, rivals: 0, relayed: false, question: null, ...extra }) as unknown as MatchView;
    for (const l of ["fr", "en"] as const) propre(page(l, h(Lobby, { v: vue({ status: "LOBBY", world: null, code: "ABC234" }), busy: false, onStart() {}, onSwitch() {}, onLeave() {}, onEnd() {} })), "salon");
    let essais = 0;
    for (let t = 0; t < 120 && !outcome; t++) {
      const v = vue(); let mien: unknown = null;
      for (const l of ["fr", "en"] as const) for (const x of etat(v, textes(l))) expect(x, `état ${mode}`).not.toMatch(/undefined|NaN|\{\w+\}/);
      if (e.active(s, 0)) {
        const boite = doc.createElement("div"); body.appendChild(boite); const root = createRoot(boite as never); let brouillon: Record<string, unknown> | null = null;
        const Sonde = () => { const [d, set] = useState(() => debut(v)); brouillon = d; return h(LocaleProvider, { locale: "fr", children: h(Choices, { v, d, set }) }); };
        await act(async () => root.render(h(Sonde)));
        propre(page("fr", h(Choices, { v, d: brouillon, set() {} })), `${mode} manche ${t}`); propre(page("en", h(Choices, { v, d: brouillon, set() {} })), `${mode} manche ${t}`);
        for (let k = 0; k < 14; k++) {
          if (complete(v, brouillon)) { essais++; const d = brouillon; expect(() => e.check(s, 0, JSON.parse(JSON.stringify(d))), `${mode} ${JSON.stringify(d)}`).not.toThrow(); mien = JSON.parse(JSON.stringify(d)); if (k > 4 && r.next() < 0.25) break; }
          const b = boite.all((x: MiniNode) => (x.nodeName === "BUTTON" || x.nodeName === "SELECT") && !x.disabled && !x.hasAttribute("disabled")); if (!b.length) break;
          const x = b[r.int(0, b.length - 1)]!; await act(async () => { if (x.nodeName === "BUTTON") dispatch(x, "click"); else { const o = x.options as MiniNode[]; x.value = o[r.int(0, o.length - 1)]!.value ?? o[0]!.getAttribute("value"); dispatch(x, "change"); } });
        }
        propre(page("en", h(Choices, { v, d: brouillon, set() {} })), `${mode} choisi, manche ${t}`);
        await act(async () => root.unmount()); body.removeChild(boite);
        // au hasard, un écran riche peut rester à moitié rempli : on complète alors comme un adversaire
        if (mien === null) mien = e.bot(s, 0, r);
      }
      const moves = gens.map((p, i) => ({ p, i })).filter(({ i }) => e.active(s, i)).map(({ p, i }) => { const choice = e.check(s, i, i === 0 ? mien : e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; });
      const z = e.resolve(s, moves, r), vus: Ev[] = [...(t % 7 === 0 ? [{ k: "retenue", to: [0] }] : []), ...z.events.filter((x) => !x.to || x.to.includes(0))];
      for (const x of vus) if (!raconter(v, [x], ecoleFr).length) muets.add(`${mode} ${x.k}`);
      // quand un fait nomme l'élève, son nom inventé est suivi de « (toi) »
      for (const x of vus) { const nom = v.seats[0]!.short; for (const ligne of raconter(v, [x], ecoleFr)) if (ligne.includes(nom)) expect(ligne, mode).toContain(`${nom} (toi)`); }
      for (const l of ["fr", "en"] as const) for (const ligne of raconter(v, vus, l === "fr" ? ecoleFr : ecoleEn)) expect(ligne, `${mode} ${JSON.stringify(vus)}`).not.toMatch(/undefined|NaN|\{\w+\}|\((s|x|es)\)/);
      s = z.state; outcome = z.outcome; for (const c of releveDe(vue())) expect(textes("fr").releve[c.x] ?? ecoleFr.mots[`lot-${c.x}` as never], `relevé ${c.x}`).toBeTruthy();
    }
    expect(outcome, "partie finie").not.toBeNull(); expect(essais, "coups complets proposés par l'écran").toBeGreaterThan(0);
    const o = outcome!; raisons.add(o.reason);
    for (const l of ["fr", "en"] as const) { expect((l === "fr" ? ecoleFr : ecoleEn).end.reasons[o.reason], `${l} fin ${o.reason}`).toBeTruthy(); for (const mine of [true, false]) propre(page(l, h(Finish, { v: vue({ status: "FINISHED", end: { won: o.won, mine, reason: o.reason, stars: mine ? 2 : 0, score: 12, rank: mine ? 1 : 3, xp: 40, merit: { gained: 30, points: 120 }, results: o.results, review: [{ skill: "Une notion", subject: "Français", right: 1, asked: 3, href: null }], saison: null } }) })), "fin"); }
  }, 60_000);
});

describe("textes", () => {
  it("rien ne manque à l'écran, dans aucune des deux langues", () => { expect([...manque].sort()).toEqual([]); });
  it("chaque fait public a sa phrase, sauf ceux que la scène montre seule", () => { expect([...muets].filter((x) => !TUS.has(x)).sort()).toEqual([]); });
  it("les deux langues ont les mêmes clés, et chaque mode, variante et règle a son texte", () => {
    const cles = (o: unknown, p = ""): string[] => (o && typeof o === "object" ? Object.entries(o).flatMap(([k, x]) => cles(x, `${p}.${k}`)) : [p]);
    expect(cles(ecoleEn).sort()).toEqual(cles(ecoleFr).sort());
    for (const m of ECOLE_MODES) { const e = ENGINES[`${E}/${m}`]!; for (const t of [ecoleFr, ecoleEn]) { expect(t.modes[m], m).toBeTruthy(); for (const v of e.variants) expect(t.variantes[`${m}/${v}`] ?? t.variantes[v], `${m}/${v}`).toBeTruthy(); for (const k of Object.keys(e.rules.parse({}) as object)) expect(t.regles[`${m}/${k}`] ?? t.regles[k], `${m}/${k}`).toBeTruthy(); } }
    expect(UNIVERSES.find((x) => x.code === E)!.modes.map((m) => m.code)).toEqual(Object.keys(ecoleFr.modes));
  });
});

describe("typographie", () => {
  it("élide devant une voyelle, et ne laisse jamais un deux-points seul à la ligne", async () => {
    const { mets } = await vi.importActual<typeof import("@/i18n/ecole")>("@/i18n/ecole");
    expect(mets("le mensonge de {b} : +{n}", { b: "Orukaï", n: 20 })).toBe("le mensonge d'Orukaï\u00a0: +20");
    expect(mets("le mensonge de {b}", { b: "Kodjiro" })).toBe("le mensonge de Kodjiro");
    expect(JSON.stringify(ecoleFr)).not.toMatch(/ [:;!?»%]/);
  });
});
