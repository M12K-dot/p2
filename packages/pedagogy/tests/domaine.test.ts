/** Les quinze modes du Domaine, moteur seul : fins, reprise, secrets, et la règle propre à chacun. */
import { describe, expect, it } from "vitest";
import { Rng } from "../src/rng";
import { RuleError, domaine, type Engine, type Move } from "../src/univers";
import { valeur } from "../src/univers/domaine/collecte";
import { partie } from "./domaine-equilibre";
import { taux } from "./domaine-taupe-equilibre";
import { TOPICS } from "./univers-sim";

const E = (mode: string) => domaine.DOMAINE_ENGINES[`domaine/${mode}`]!, MODES = Object.keys(domaine.DOMAINE_ENGINES).map((k) => k.split("/")[1]!);
type Any = Record<string, never> & { agents: Record<string, never>[] };
const begin = (mode: string, n: number, o: { seed?: number; variant?: string; short?: boolean; week?: number; bots?: number; rules?: object } = {}) => { const e = E(mode); return e.setup({ seed: o.seed ?? 3, seats: Array.from({ length: n }, (_, i) => ({ bot: i >= n - (o.bots ?? 0), skill: 0.7, team: 0 })), topics: TOPICS, rules: e.rules.parse(o.rules ?? {}), difficulty: 1, variant: o.variant ?? e.variants[0]!, short: o.short ?? true, week: o.week ?? 0 }); };
/** Une manche où chacun réussit ce qu'on lui dit de faire ; les autres passent. */
const play = (mode: string, s: unknown, choices: Record<number, unknown>, ok = true, seed = 1) => E(mode).resolve(s, Object.entries(choices).map(([seat, c]): Move<unknown> => ({ seat: Number(seat), choice: E(mode).check(s, Number(seat), c), score: ok ? 1 : 0, strength: ok ? 1 : 0 })), new Rng(seed));
const see = <W,>(mode: string, s: unknown, seat: number | null = 0) => E(mode).view(s, seat) as W;
const refuses = (mode: string, s: unknown, seat: number, c: unknown, code: string) => { try { E(mode).check(s, seat, c); } catch (e) { expect(e).toBeInstanceOf(RuleError); expect((e as RuleError).code).toBe(code); return; } throw new Error(`accepté : ${JSON.stringify(c)}`); };

describe.each(MODES)("%s", (mode) => {
  const e = E(mode), n = Math.max(e.seats.min, e.seats.fill);
  it("se gagne en répondant bien, se perd en répondant mal, et finit toujours", () => {
    for (const variant of e.variants) for (const short of [true, false]) {
      const many = (skill: number) => Array.from({ length: 30 }, (_, i) => partie(e, { seed: i + 1, seats: n, people: 1, skill, variant, short })), good = many(0.97), bad = many(0.05);
      const won = (x: typeof good) => x.filter((p) => p.outcome.results[0]!.won).length / x.length; expect(won(good), `${variant} ${short}`).toBeGreaterThan(0.35); expect(won(bad), `${variant} ${short}`).toBeLessThan(0.3); expect(won(good)).toBeGreaterThan(won(bad) + 0.2);
      for (const p of [...good, ...bad]) { expect(p.turn).toBeLessThanOrEqual(30); expect(p.outcome.results).toHaveLength(n); for (const r of p.outcome.results) { expect(r.stars).toBeGreaterThanOrEqual(r.won ? 1 : 0); expect(r.stars).toBeLessThanOrEqual(r.won ? 3 : 1); expect(Number.isInteger(r.score) && r.score >= 0).toBe(true); } }
    }
  }, 60_000);
  it("reprend exactement où on l'a laissée : l'état passe par la base et revient pareil", () => {
    for (let seed = 1; seed <= 6; seed++) {
      let a = begin(mode, n, { seed }), b: unknown = JSON.parse(JSON.stringify(a)); const r = new Rng(seed);
      for (let t = 0; t < 40; t++) { const moves = Array.from({ length: n }, (_, i) => i).filter((i) => e.active(a, i)).map((seat): Move<unknown> => { const choice = e.check(a, seat, e.bot(a, seat, r)), ok = Number(e.demand(a, seat, choice) === null || r.next() < 0.7); return { seat, choice, score: ok, strength: ok }; }); const x = e.resolve(a, moves, new Rng(t)), y = e.resolve(b, JSON.parse(JSON.stringify(moves)) as Move<unknown>[], new Rng(t)); expect(JSON.parse(JSON.stringify(x))).toEqual(JSON.parse(JSON.stringify(y))); a = x.state; b = JSON.parse(JSON.stringify(y.state)); if (x.outcome) break; }
    }
  });
  it("une manche où personne ne répond passe, sans planter ni faire gagner", () => { let s = begin(mode, n); for (let t = 0; t < 40; t++) { const x = e.resolve(s, [], new Rng(t)); s = x.state; if (x.outcome) { expect(x.outcome.results.filter((q) => q.won).length).toBeLessThan(n); return; } } throw new Error("sans fin"); });
  it("refuse n'importe quoi, sans changer la partie", () => { const s = begin(mode, n), was = JSON.stringify(s); for (const c of [null, 7, "x", {}, { triche: 1 }, [], { observer: -1 }, { creuser: 99 }, { tourner: "a", sens: 1 }, { faire: 1.5 }]) { let ok = false; try { e.check(s, 0, c); ok = true; } catch (x) { expect(x).toBeInstanceOf(RuleError); } expect(ok, JSON.stringify(c)).toBe(false); } expect(JSON.stringify(s)).toBe(was); });
  it("un spectateur regarde sans rien apprendre de secret, et la vue ne donne pas l'état lui-même", () => { const s = begin(mode, n), v = JSON.stringify(e.view(s, null)); expect(v).not.toMatch(/"(r|skill|seed|crew|real|watcher|skies|base)":(?!null)/); const w = e.view(s, 0) as { agents: { given?: number }[] }; if (w.agents[0]) w.agents[0].given = 999; expect(JSON.stringify(s)).not.toContain("999"); });
});

describe("la règle de chaque mode", () => {
  it("Plan : tracé à l'encre, il ne change plus ; en marche, on ne fait que couvrir", () => {
    let s = begin("le-plan-d-evasion", 4); s = play("le-plan-d-evasion", s, { 0: { tracer: 0, par: 1 }, 1: { tracer: 0, par: 1 }, 2: { observer: 1 }, 3: { observer: 1 } }).state; const v = see<domaine.PlanView>("le-plan-d-evasion", s);
    expect(v.zones[0]!.path).toBe(1); expect(v.zones[1]!.lit.every((x) => x !== null)).toBe(true); refuses("le-plan-d-evasion", s, 0, { tracer: 0, par: 2 }, "deja-trace"); refuses("le-plan-d-evasion", s, 0, { couvrir: 0 }, "pas-encore-parti");
    while (!see<domaine.PlanView>("le-plan-d-evasion", s).marche) s = play("le-plan-d-evasion", s, {}).state; refuses("le-plan-d-evasion", s, 0, { observer: 2 }, "plan-ferme"); refuses("le-plan-d-evasion", s, 0, { couvrir: 4 }, "trop-loin");
  });
  it("Plan : une terrasse éclairée et bien couverte se traverse sans être vu", () => {
    for (let seed = 1; seed < 30; seed++) { let s = begin("le-plan-d-evasion", 4, { seed }); const lit = (s as unknown as { zones: { lit: boolean[] }[] }).zones[0]!.lit.indexOf(true); s = play("le-plan-d-evasion", s, Object.fromEntries([0, 1, 2, 3].map((i) => [i, { tracer: 0, par: lit }]))).state; while (!see<domaine.PlanView>("le-plan-d-evasion", s).marche) s = play("le-plan-d-evasion", s, {}).state; const open = play("le-plan-d-evasion", s, {}).events, held = play("le-plan-d-evasion", s, Object.fromEntries([0, 1, 2, 3].map((i) => [i, { couvrir: 0 }]))).events; expect(open.find((x) => x.t === 0)!.k).toBe("vu"); expect(held.find((x) => x.t === 0 && x.s === undefined)!.k).toBe("ombre"); }
  });
  it("Collecte : de près on note le double et on attire plus ; à l'abri, un trio vaut une prime ; trop d'attention, le carnet part", () => {
    const m = "la-collecte-d-informations"; let s = begin(m, 2), v = see<domaine.CollecteView>(m, s); const calm = v.windows.findIndex((_, i) => !v.doubt.includes(i % 4)), far = see<domaine.CollecteView>(m, play(m, s, { 0: { fenetre: calm, pres: false } }).state).mine!, near = see<domaine.CollecteView>(m, play(m, s, { 0: { fenetre: calm, pres: true } }).state).mine!;
    expect(Math.max(...near.notes)).toBe(Math.max(...far.notes) * 2); expect(near.attention).toBe(v.close); expect(far.attention).toBe(v.far); expect(valeur([1, 1, 1], v.trio)).toBe(3 + v.trio); expect(valeur([3, 0, 0], v.trio)).toBe(3); refuses(m, s, 0, { abri: true }, "rien-a-ranger");
    for (let t = 0; t < 6; t++) { v = see<domaine.CollecteView>(m, s); const x = play(m, s, { 0: { fenetre: 0, pres: true } }, true, t); s = x.state; if (x.events.some((q) => q.k === "confisque")) { expect(see<domaine.CollecteView>(m, s).mine!.notes).toEqual([0, 0, 0]); return; } } throw new Error("jamais confisqué");
  });
  it("Rebours : une porte calée ne descend pas, tirer fait avancer l'autre, une porte tombée se relève", () => {
    const m = "le-compte-a-rebours"; let s = begin(m, 4); const was = see<domaine.ReboursView>(m, s).doors.map((d) => d.left); s = play(m, s, { 0: { caler: 0 }, 1: { caler: 0 }, 2: { avancer: true } }).state; let v = see<domaine.ReboursView>(m, s); expect(v.doors[0]!.left).toBe(was[0]); expect(v.doors[1]!.left).toBe(was[1]! - 1); expect(v.agents[2]!.at).toBe(1);
    s = play(m, s, { 2: { tirer: 3 } }).state; expect(see<domaine.ReboursView>(m, s).agents[3]!.at).toBe(1); while (see<domaine.ReboursView>(m, s).doors[0]!.left > 0) s = play(m, s, {}).state; refuses(m, s, 0, { avancer: true }, "porte-tombee");
    for (let i = 0; i < 4 && see<domaine.ReboursView>(m, s).doors[0]!.left <= 0; i++) s = play(m, s, { 0: { relever: 0 }, 1: { relever: 0 }, 2: { relever: 0 } }).state; v = see<domaine.ReboursView>(m, s); expect(v.doors[0]!.left).toBeGreaterThan(0);
  });
  it("Gardien : l'immobile est une ombre, celui qui bouge sous la lampe retourne au départ, une lampe chaude se repose", () => {
    const m = "le-gardien", s = begin(m, 5, { variant: "veilleur" }), v = see<domaine.GardienView>(m, s, null), g = v.guard, i = [0, 1, 2, 3, 4].find((x) => x !== g)!, at = v.agents[i]!.at!; const seen = play(m, s, { [g]: { lampe: 0 }, [i]: { vers: at + 4, court: false } }); expect(seen.events.map((x) => x.k)).toContain("vu"); expect(see<domaine.GardienView>(m, seen.state, null).agents[i]!.at).toBeLessThan(4); refuses(m, seen.state, g, { lampe: 0 }, "lampe-chaude");
    const safe = play(m, s, { [g]: { lampe: 1 }, [i]: { vers: at + 4, court: false } }); expect(safe.events.map((x) => x.k)).not.toContain("vu"); const still = play(m, safe.state, { [g]: { lampe: 0 }, [i]: { ombre: true } }); expect(still.events.map((x) => x.k)).not.toContain("vu"); expect(E(m).demand(s, i, { ombre: true })).toBeNull(); refuses(m, s, i, { vers: at + 12, court: true }, "trop-loin");
  });
  it("Ressources : l'outil va deux fois plus vite et s'use, la fouille remplit la malle, la faim ralentit de moitié", () => {
    const m = "les-ressources-limitees", s = begin(m, 4), v0 = see<domaine.RessourcesDomaineView>(m, s), t = v0.stages[0]!.tool, tool = see<domaine.RessourcesDomaineView>(m, play(m, s, { 0: { passer: "outil" } }).state), hands = see<domaine.RessourcesDomaineView>(m, play(m, s, { 0: { passer: "mains" } }).state); expect(tool.stages[0]!.done).toBeCloseTo(hands.stages[0]!.done * 2, 1); expect(tool.chest[t]).toBeLessThan(v0.chest[t]!); expect(hands.chest[t]).toBe(v0.chest[t]);
    expect(see<domaine.RessourcesDomaineView>(m, play(m, s, { 0: { fouiller: t } }).state).chest[t]).toBeGreaterThan(v0.chest[t]!); const poor = begin(m, 4, { rules: { food: 1, meal: 1 } }), then = play(m, poor, {}).state; expect(see<domaine.RessourcesDomaineView>(m, then).hungry).toBe(true); expect(see<domaine.RessourcesDomaineView>(m, play(m, then, { 0: { passer: "mains" } }).state).stages[0]!.done).toBeCloseTo(hands.stages[0]!.done / 2, 1);
  });
  it("Plan secret : on ne voit jamais son code avant qu'on le souffle, et chaque élément a un seul souffleur", () => {
    const m = "le-plan-secret"; let s = begin(m, 4); for (let i = 0; i < 4; i++) { const v = see<domaine.SecretView>(m, s, i); expect(v.hatches[i]!.code).toEqual([null, null, null]); }
    for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) expect([0, 1, 2, 3].filter((i) => see<domaine.SecretView>(m, s, i).hatches[j]!.mine.includes(k))).toHaveLength(1);
    const code = (s as unknown as { hatches: { code: number[] }[] }).hatches[0]!.code; for (let k = 0; k < 3; k++) { const who = [1, 2, 3].find((i) => see<domaine.SecretView>(m, s, i).hatches[0]!.mine.includes(k))!; s = play(m, s, { [who]: { souffler: 0, quoi: k } }).state; expect(see<domaine.SecretView>(m, s).hatches[0]!.code[k]).toBe(code[k]); }
    refuses(m, s, 0, { ouvrir: code.map((x, k) => (k ? x : (x + 1) % 4)) }, "contre-indice"); expect(play(m, s, { 0: { ouvrir: code } }).events.map((x) => x.k)).toContain("ouvre"); const loud = play(m, begin(m, 4), { 0: { ouvrir: code.map((x) => (x + 1) % 4) } }); expect(loud.events.map((x) => x.k)).toContain("bruit"); expect(see<domaine.SecretView>(m, loud.state).noise).toBe(1);
  });
  it("Taupe : renseigner scelle la galerie et rien ne dit qui ; surveiller ne le dit qu'à soi ; le conseil la démasque", () => {
    const m = "la-taupe"; let s = begin(m, 6); const mole = (s as Any).agents.findIndex((a) => a.mole), loyal = [0, 1, 2, 3, 4, 5].filter((i) => i !== mole); for (const i of loyal) { const v = see<domaine.TaupeView>(m, s, i); expect(v.mole).toBe(false); expect(v.agents.filter((a, j) => j !== i && a.mole !== null)).toEqual([]); } expect(see<domaine.TaupeView>(m, s, mole).mole).toBe(true);
    const a = loyal[0]!, b = loyal[1]!, x = play(m, s, { [mole]: { renseigner: 0 }, [a]: { creuser: 0 }, [b]: { surveiller: mole }, [loyal[2]!]: { creuser: 1 } }); expect(x.events.filter((q) => q.k === "creuse").map((q) => q.s)).toContain(mole); expect(x.events.find((q) => q.k === "scelle")!.t).toBe(0); expect(x.events.find((q) => q.k === "pris")!.to).toEqual([b]); const v = see<domaine.TaupeView>(m, x.state, a); expect(v.posts[0]!.done).toBe(0); expect(v.posts[1]!.done).toBeGreaterThan(0); expect(v.leaks[0]!.who.sort()).toEqual([mole, a].sort()); refuses(m, s, a, { renseigner: 0 }, "pas-ton-role");
    s = x.state; while (!see<domaine.TaupeView>(m, s).council) s = play(m, s, {}).state; const y = play(m, s, Object.fromEntries(loyal.map((i) => [i, { vote: mole }]))); expect(y.events.map((q) => q.k)).toContain("taupe-vue"); expect(see<domaine.TaupeView>(m, y.state, mole).agents[mole]!.shown).toBe(true); expect(see<domaine.TaupeView>(m, y.state, a).councils).toEqual([]);
  });
  it("Taupe : une galerie scellée s'effondre un peu, jamais plus que ce qu'elle a ; démasquée, la taupe ralentit sans rien cacher", () => {
    const m = "la-taupe"; let s = begin(m, 6, { short: false }); const mole = (s as Any).agents.findIndex((a) => a.mole), [a, b, c, d] = [0, 1, 2, 3, 4, 5].filter((i) => i !== mole) as [number, number, number, number]; s = play(m, s, { [a]: { creuser: 0 }, [b]: { creuser: 0 }, [c]: { creuser: 0 }, [d]: { creuser: 0 } }).state; const v = see<domaine.TaupeView>(m, s, mole); expect(v.busy).toBe(false); expect(v.fall).toBeGreaterThan(1); expect(v.fall).toBeLessThan(4);
    let x = play(m, s, { [mole]: { renseigner: 0 }, [a]: { creuser: 0 } }); expect(x.events.find((q) => q.k === "eboule")!.n).toBe(v.fall); expect(see<domaine.TaupeView>(m, x.state, a).posts[0]!.done).toBeCloseTo(4 - v.fall, 1); expect(see<domaine.TaupeView>(m, x.state, mole).busy).toBe(true); expect(see<domaine.TaupeView>(m, x.state, a).busy).toBe(false); refuses(m, x.state, mole, { renseigner: 0 }, "gardien-occupe");
    const none = play(m, s, { [mole]: { renseigner: 2 } }); expect(none.events.some((q) => q.k === "eboule")).toBe(false); expect(see<domaine.TaupeView>(m, none.state, a).posts[2]!.done).toBe(0);
    s = play(m, x.state, { [a]: { surveiller: mole } }).state; x = play(m, s, { [a]: { vote: mole }, [b]: { vote: mole }, [c]: { vote: mole }, [d]: { vote: null } }); s = x.state; expect(E(m).camp!(s, mole)).toBe(1); expect(E(m).camp!(s, a)).toBe(0); const free = play(m, s, { [a]: { creuser: 1 }, [b]: { creuser: 1 } }), held = play(m, s, { [a]: { creuser: 1 }, [b]: { creuser: 1 }, [mole]: { renseigner: 1 } }); expect(free.events.find((q) => q.k === "avance")!.n).toBe(2); expect(held.events.find((q) => q.k === "avance")!.n).toBe(1); expect(held.events.find((q) => q.k === "gene")).toMatchObject({ s: mole, t: 1 });
    // un raté de la taupe démasquée ne gêne rien
    const miss = E(m).resolve(s, [{ seat: mole, choice: { renseigner: 1 }, score: 0, strength: 0 }, { seat: a, choice: { creuser: 1 }, score: 1, strength: 1 }], new Rng(1)); expect(miss.events.map((q) => q.k).sort()).toEqual(["avance", "creuse", "rate"]);
  });
  it("Taupe : les votes et leurs raisons restent cachés jusqu'au bilan, où tout le monde les lit", () => {
    const m = "la-taupe"; let s = begin(m, 6), end = null; const mole = (s as Any).agents.findIndex((a) => a.mole), [a, b, c, d, e] = [0, 1, 2, 3, 4, 5].filter((i) => i !== mole) as [number, number, number, number, number]; s = play(m, s, { [mole]: { renseigner: 0 }, [a]: { surveiller: mole }, [b]: { creuser: 0 }, [c]: { creuser: 1 } }).state; while (!see<domaine.TaupeView>(m, s).council) s = play(m, s, {}).state; s = play(m, s, { [a]: { vote: mole }, [c]: { vote: b }, [d]: { vote: b }, [e]: { vote: null } }).state; for (let k = 0; k < 20 && !end; k++) { for (const i of [0, 1, 2, 3, 4, 5, null]) { const v = see<domaine.TaupeView>(m, s, i); expect(v.councils).toEqual([]); expect(JSON.stringify(v)).not.toContain('"saw"'); } const x = play(m, s, {}); s = x.state; end = x.outcome; }
    const [one] = see<domaine.TaupeView>(m, s, b).councils; expect(one).toMatchObject({ round: 3, leaks: 1, out: b, mole: false }); expect(Object.fromEntries(one!.votes.map((v) => [v.by, [v.on, v.seen, v.saw]]))).toEqual({ [a]: [mole, 1, true], [c]: [b, 1, false], [d]: [b, 1, false], [e]: [null, 0, false] });
  });
  it("Taupe : un élève juste à 70 % a une vraie chance dans les deux rôles, seul ou à plusieurs", () => {
    for (const [people, seats] of [[1, 6], [1, 8], [3, 6], [6, 6]] as const) for (const short of [true, false]) { const mole = taux({ people, seats, short, skill: 0.7, role: "taupe" }, 150), digs = taux({ people, seats, short, skill: 0.7, role: "mineur" }, 150); expect(mole.won, `taupe ${people}/${seats}`).toBeGreaterThan(0.32); expect(mole.won, `taupe ${people}/${seats}`).toBeLessThan(0.62); expect(digs.won, `mineur ${people}/${seats}`).toBeGreaterThan(0.38); expect(digs.won, `mineur ${people}/${seats}`).toBeLessThan(0.88); }
  }, 60_000);
  it("Taupe : plus elle renseigne, plus elle se fait voir, et les votes lui coûtent ; creuser sans rien dire ne lui fait rien gagner", () => {
    for (const [people, seats] of [[1, 6], [6, 6]] as const) { const t = (o: object) => taux({ people, seats, skill: 0.7, role: "taupe", ...o }, 200), none = t({ parle: 0 }), some = t({ parle: 0.5 }), all = t({ parle: 1 }), mute = t({ parle: 1, muets: true }); expect(none.won).toBeLessThan(0.05); expect(all.won).toBeLessThan(0.62); expect(all.shown).toBeGreaterThan(some.shown + 0.15); expect(mute.won).toBeGreaterThan(all.won + 0.1); expect(taux({ people, seats, skill: 0.7, role: "mineur" }, 200).won).toBeGreaterThan(taux({ people, seats, skill: 0.7, role: "mineur", muets: true }, 200).won); }
  }, 60_000);
  it("Porte : tourner une serrure entraîne la sienne, et la solution annoncée ouvre vraiment", () => {
    for (const variant of E("la-porte-interdite").variants) for (let seed = 1; seed <= 12; seed++) { let s = begin("la-porte-interdite", 1, { seed, variant }); const sol = domaine.solution(s as never) as { tourner: number; sens: 1 | -1 }[]; expect(sol.length).toBeGreaterThanOrEqual(3); const v = see<domaine.PorteView>("la-porte-interdite", s), c = sol[0]!, l = v.locks[c.tourner]!, next = see<domaine.PorteView>("la-porte-interdite", play("la-porte-interdite", s, { 0: c }).state); expect(next.locks[c.tourner]!.at).toBe((l.at + c.sens + 4) % 4); if (l.link !== c.tourner) expect(next.locks[l.link]!.at).toBe((v.locks[l.link]!.at + c.sens * l.way + 4) % 4); let out = null; for (const k of sol) { const x = play("la-porte-interdite", s, { 0: k }); s = x.state; out = x.outcome; } expect(out?.reason).toBe("porte-ouverte"); }
  });
  it("Carte : on ne dessine qu'à côté du tracé, la sortie ne se montre qu'une fois dessinée, la flèche dit vrai", () => {
    const m = "la-carte-incomplete", go = (side: number, d: number) => [-side, 1, side, -1][d]!;
    for (let seed = 1; seed <= 15; seed++) {
      let s = begin(m, 1, { seed, short: false }), at = see<domaine.CarteView>(m, s).start, out: string | undefined, steps = 0; const exit = (s as unknown as { exit: number }).exit; refuses(m, s, 0, { dessiner: exit }, "trop-loin");
      // suivre les flèches, case après case, mène à la sortie ; quand il n'y a qu'un passage, on le prend
      while (!out && steps++ < 30) { let v = see<domaine.CarteView>(m, s); expect(v.exit).toBeNull(); if (v.quiet.includes(at)) { const x = play(m, s, { 0: { ecouter: at } }); s = x.state; out = x.outcome?.reason; if (out) break; v = see<domaine.CarteView>(m, s); } const d = v.cells[at]!.arrow ?? v.cells[at]!.ways!.indexOf(true), to = at + go(v.side, d); if (!v.edge.includes(to)) break; const x = play(m, s, { 0: { dessiner: to } }); s = x.state; out = x.outcome?.reason; at = to; }
      expect(at === exit || out === "bougie-eteinte", `graine ${seed} : ${at} ${exit} ${out}`).toBe(true);
    }
  });
  it("Sauvetage : aller puis ramener, une grille tenue attend, une grille tombée renvoie au hall", () => {
    const m = "le-sauvetage"; let s = begin(m, 2, { short: false }), v = see<domaine.SauvetageView>(m, s); const lane = 0, d = v.lanes[lane]!.mate; refuses(m, s, 0, { avancer: true }, "hors-de-portee"); s = play(m, s, { 0: { entrer: lane }, 1: { tenir: 1 } }).state; v = see<domaine.SauvetageView>(m, s); expect(v.agents[0]).toMatchObject({ hall: false, at: 1 }); expect(v.lanes[1]!.left).toBe(see<domaine.SauvetageView>(m, begin(m, 2, { short: false })).lanes[1]!.left);
    for (let k = 1; k < d; k++) s = play(m, s, { 0: { avancer: true } }).state; for (let k = 0; k < 6 && !see<domaine.SauvetageView>(m, s).agents[0]!.hall; k++) s = play(m, s, { 0: { ramener: true } }).state; expect(see<domaine.SauvetageView>(m, s).lanes[lane]!.mate).toBe(0); refuses(m, s, 0, { entrer: lane }, "deja-sauve");
  });
  it("Double mission : on ne voit que la couleur des autres, et leur porte ne s'ouvre qu'éclairée", () => {
    const m = "la-double-mission"; let s = begin(m, 2); const a = see<domaine.DoubleView>(m, s, 0), b = see<domaine.DoubleView>(m, s, 1); expect(a.groups[0]!.wants.every((x) => x === null)).toBe(true); expect(a.groups[1]!.wants[0]).not.toBeNull(); expect(b.groups[1]!.wants.every((x) => x === null)).toBe(true); const good = a.groups[1]!.wants[0]!; refuses(m, s, 0, { levier: (good + 1) % 3, pour: 0 }, "mauvais-levier");
    s = play(m, s, { 1: { franchir: true } }).state; expect(see<domaine.DoubleView>(m, s).groups[1]!.at).toBe(0); s = play(m, s, { 0: { levier: good, pour: 0 } }).state; expect(see<domaine.DoubleView>(m, s).groups[1]!.at).toBe(1);
  });
  it("Fausse sortie : une seule porte a les quatre signes, et ce qu'on vérifie reste à soi", () => {
    const m = "la-fausse-sortie"; for (const variant of E(m).variants) for (let seed = 1; seed <= 20; seed++) { const s = begin(m, 3, { seed, variant }), x = s as unknown as { signs: boolean[][]; real: number }; expect(x.signs.filter((g) => g.every(Boolean))).toHaveLength(1); expect(x.signs[x.real]!.every(Boolean)).toBe(true); const y = play(m, s, { 0: { verifier: 0, signe: 2 } }); expect(see<domaine.SortieView>(m, y.state).doors[0]!.signs[2]).toBe(x.signs[0]![2]); expect(see<domaine.SortieView>(m, y.state, 1).doors[0]!.signs[2]).toBeNull(); const wrong = (x.real + 1) % x.signs.length, z = play(m, s, { 0: { sortir: wrong } }); expect(see<domaine.SortieView>(m, z.state, 1).barred).toEqual([wrong]); expect(E(m).active(z.state, 0)).toBe(false); expect(play(m, s, { 0: { sortir: x.real } }).events.map((q) => q.k)).toContain("dehors"); }
  });
  it("Nuit : son métier compte double, la lampe fait monter l'alerte, un talent ne sert qu'une fois", () => {
    const m = "la-nuit-de-l-evasion"; for (let seed = 1; seed <= 12; seed++) { const s = begin(m, 4, { seed }), v = see<domaine.NuitView>(m, s), job = [0, 1, 2].find((k) => k !== v.watch)!, own = v.agents.findIndex((a) => a.role === v.jobs[job]!.role), other = v.agents.findIndex((a) => a.role !== v.jobs[job]!.role), done = (i: number) => see<domaine.NuitView>(m, play(m, s, { [i]: { tache: job } }).state).jobs[job]!.done; if (own >= 0) expect(Math.min(v.jobs[job]!.need, done(other) * 2)).toBeCloseTo(done(own), 1); const lit = play(m, s, { 0: { tache: v.watch! } }); expect(see<domaine.NuitView>(m, lit.state).alert).toBeGreaterThan(0); const t = play(m, s, { 0: { talent: true } }).state; refuses(m, t, 0, { talent: true }, "talent-joue"); }
  });
  it("Forêt : ce qui manque la nuit fatigue, et rien ne fatigue quand tout est là", () => {
    const m = "la-survie-en-foret"; let s = begin(m, 4); s = play(m, s, {}).state; const hungry = play(m, s, {}); expect(hungry.events.map((x) => x.k)).toContain("manque"); expect(see<domaine.ForetView>(m, hungry.state).fatigue).toBeGreaterThan(0); const easy = begin(m, 4, { rules: { water: 0, food: 0, wood: 0, shelter: 0 } }), ok = play(m, play(m, easy, {}).state, {}); expect(ok.events.map((x) => x.k)).toContain("bonne-nuit"); expect(see<domaine.ForetView>(m, ok.state).fatigue).toBe(0); refuses(m, easy, 0, { faire: 5 }, "personne-fatigue");
  });
  it("Ultime : quatre semaines, quatre règles et quatre sceaux ; le phare divise par deux ; la grille vient en dernier", () => {
    const m = "l-evasion-ultime"; for (let week = 0; week < 4; week++) { const s = begin(m, 5, { week, short: false }), v = see<domaine.UltimeView>(m, s); expect(v.week).toBe(week); expect(E(m).trophy!(s)).toBe(`saison-${week}`); expect(v.buildings.filter((b) => b.lit)).toHaveLength(week === 0 ? 2 : 1); refuses(m, s, 0, { grille: true }, "grille-fermee"); }
    for (let week = 0; week < 8; week++) expect(E(m).trophy!(begin(m, 5, { week }))).toBe(`saison-${week % 4}`);
  });
});
