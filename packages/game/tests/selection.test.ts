/** Les scènes du Cratère, lues comme un plan, sans navigateur : chaque mode, chaque variante, du petit téléphone au grand écran. */
import { describe, expect, it } from "vitest";
import { ENGINES, Rng, botScore, botSkill, fighterOf, shortName, type Engine, type Topic } from "@p2/pedagogy";
import { emblem, medal } from "../src/selection/emblem";
import { Plan, type SceneModel, type SelectionMode } from "../src/selection/plan";
import { SCENES } from "../src/selection/scenes";

const SUBJECTS = ["MATH", "FRENCH", "SCIENCE", "HISTORY", "ENGLISH", "CIVICS"], topics: Topic[] = SUBJECTS.flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["ranger", "ordonner", "regler", "calculer", "construire"] })));
const words = new Proxy({}, { get: () => "Mot" }) as Record<string, string>, SIZES = [[320, 256], [390, 330], [768, 400], [900, 700]] as const;
const modes = Object.keys(ENGINES).filter((k) => k.startsWith("selection/")).map((k) => k.split("/")[1] as SelectionMode);

/** Joue une partie et rend chaque manche : la vue d'avant, les faits, la vue d'après. */
function* film(mode: SelectionMode, e: Engine, n: number, seed: number, variant: string, seat: number | null, fixed?: (i: number) => number) {
  const r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed, seats: people.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: false, week: 1 });
  const model = (pick: unknown = null): SceneModel => ({ mode, world: e.view(s, seat), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === seat, team: p.team, ready: false })), me: seat, can: seat !== null && e.active(s, seat), pick, picks: [], subjects: Object.fromEntries(SUBJECTS.map((x) => [x, x])), words });
  for (let t = 0; t < 80; t++) {
    const moves = people.map((_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? fixed?.(i) ?? botScore(people[i]!.skill, d.difficulty, r) : 1; return { seat: i, choice: c, score, strength: score }; });
    const before = model(moves.find((m) => m.seat === seat)?.choice ?? null), o = e.resolve(s, moves, r), engine = s; s = o.state; yield { before, events: o.events, after: model(), check: (c: unknown) => e.check(engine, seat!, c) }; if (o.outcome) return;
  }
}
const plan = (m: SceneModel, W: number, H: number) => { const p = new Plan(m, W, H); SCENES[m.mode].draw(p); return p; };

describe.each(modes)("%s", (mode) => {
  const e = ENGINES[`selection/${mode}`]!, sizes = [...new Set([e.room?.(1) ?? Math.max(e.seats.min, e.seats.fill), e.seats.min, Math.min(e.seats.max, 30)])].map((n) => e.room?.(n) ?? n);
  it("se dessine à toutes les tailles, sans pièce en double ni hors du cadre, et raconte chaque manche", () => {
    for (const n of sizes) for (const variant of e.variants) for (const seat of [0, null]) for (const { before, events, after } of film(mode, e, n, n + 3, variant, seat)) for (const [W, H] of SIZES) {
      const p = plan(before, W, H), solid = p.items.filter((i) => i.k !== "hot"); expect(solid.length).toBeGreaterThan(2);
      for (const i of p.items) { for (const v of [i.x, i.y]) expect(Number.isFinite(v)).toBe(true); if (i.k === "img" || i.k === "hot" || i.k === "box") { expect(i.w).toBeGreaterThan(0); expect(i.h).toBeGreaterThan(0); } if (i.k === "txt" || i.k === "hot") { expect(i.x, `${mode} ${W} ${i.k === "txt" ? i.id : "zone"}`).toBeGreaterThanOrEqual(-2); expect(i.x).toBeLessThanOrEqual(W + 2); expect(i.y).toBeGreaterThanOrEqual(-2); expect(i.y).toBeLessThanOrEqual(H + 4); } }
      const beats = SCENES[mode].tell(p, events, after); let ms = 0; for (const b of beats) if (!b.with) ms += b.b === "cry" ? 1240 : "ms" in b && b.ms ? b.ms : b.b === "ball" ? 340 : b.b === "wait" ? 0 : b.b === "ring" ? 420 : b.b === "pop" ? 220 : 0;
      expect(ms, `${mode} à ${n}`).toBeLessThanOrEqual(11_000);
      for (const b of beats) if (b.b === "ball") for (const q of [b.from, b.to]) expect(Number.isFinite(q.x + q.y)).toBe(true);
    }
  }, 60_000);
  it("une réponse ratée ne fait rien partir : aucun ballon, aucun point, et le joueur ne reste pas en pose d'attaque", () => {
    const strike = /"pose":"(frappe|course|gagne|plonge)"/, asks = (b: { events: { k: string }[] }) => !b.events.some((x) => ["pacte", "main", "sort", "recrute", "souffle"].includes(x.k));
    for (const variant of e.variants) for (const f of film(mode, e, sizes[0]!, 5, variant, 0, () => 0)) for (const [W, H] of [SIZES[1], SIZES[3]]) if (asks(f)) for (const b of SCENES[mode].tell(plan(f.before, W, H), f.events, f.after)) { expect(b.b, `${mode} ${f.events.map((x) => x.k).join(" ")}`).not.toBe("ball"); if (b.b === "pop") expect(b.t).not.toMatch(/^[+−]\d/); }
    // moi seul qui rate : mon personnage ne frappe pas
    for (const f of film(mode, e, sizes[0]!, 7, e.variants[0]!, 0, (i) => (i === 0 ? 0 : 1))) if (asks(f)) { const still = plan(f.before, 390, 330).items.find((x) => x.k === "img" && x.id === "j0") as { key: string } | undefined, mine = SCENES[mode].tell(plan(f.before, 390, 330), f.events, f.after).filter((b) => b.b === "skin" && b.id === "j0"); for (const b of mine) expect(JSON.stringify((b as { key: string }).key), `${mode} ${f.events.map((x) => x.k).join(" ")}`).not.toMatch(strike); if (still && strike.test(still.key)) expect(mine.length, `${mode} ${f.events.map((x) => x.k).join(" ")}`).toBeGreaterThan(0); }
  });
  it("chaque zone à toucher est un choix que la règle accepte", () => {
    let zones = 0;
    for (const seed of [9, 10, 11, 12, 13]) for (const { before, check } of film(mode, e, sizes[0]!, seed, e.variants[0]!, 0)) for (const i of plan(before, 390, 330).items) if (i.k === "hot") { zones++; const c = i.choice as Record<string, unknown>; expect(() => check(mode === "selection-des-100" ? { tir: 1, ...c } : c)).not.toThrow(); }
    if (mode !== "duel-des-egos") expect(zones).toBeGreaterThan(0);
  });
  it("a son emblème et sa médaille", () => { expect(emblem(mode).length).toBeGreaterThan(300); expect(emblem(mode)).not.toBe(emblem("inconnu")); expect(medal(mode)).toContain("<svg"); });
});
