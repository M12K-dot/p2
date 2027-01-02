import { describe, expect, it } from "vitest";
import { ARENA, FIGHTER_SEED_MAX, Rng, arenaSeed, auraOf, botAssault, cut, drawBots, drawFighters, fighterOf, shortName, strike, survivorsAfter, tournamentXp, type Contender } from "../src";

const c = (id: string, power: number, x: Partial<Contender> = {}): Contender => ({ id, bot: false, played: true, power, before: 0, ...x });

describe("tournoi : la puissance", () => {
  it("une bonne réponse vaut 100, l'enchaînement l'augmente jusqu'au double, une erreur le coupe", () => {
    let combo = 0;
    const got: number[] = [];
    for (let i = 0; i < 8; i++) { const b = strike(combo, { score: 1, hints: 0, ultimate: false }); combo = b.combo; got.push(b.power); }
    expect(got).toEqual([100, 120, 140, 160, 180, 200, 200, 200]);
    expect(strike(6, { score: 0.5, hints: 0, ultimate: false })).toEqual({ power: 100, combo: 0 });
    expect(strike(6, { score: 0, hints: 0, ultimate: true })).toEqual({ power: 0, combo: 0 });
  });
  it("l'attaque ultime double, les indices retirent, une note hors bornes est ramenée", () => {
    expect(strike(0, { score: 1, hints: 0, ultimate: true }).power).toBe(200);
    expect(strike(0, { score: 1, hints: 1, ultimate: false }).power).toBe(75);
    expect(strike(0, { score: 1, hints: 50, ultimate: false }).power).toBe(25);
    expect(strike(0, { score: 9, hints: -3, ultimate: false }).power).toBe(100);
  });
  it("les paliers d'aura montent avec l'enchaînement", () => expect([0, 1, 2, 4, 5, 8, 9, 30].map(auraOf)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]));
});

describe("tournoi : les éliminations", () => {
  it("16, 8, 4, 2, 1 ; pour toute taille le nombre baisse et finit à 1", () => {
    expect([1, 2, 3, 4].map((r) => survivorsAfter(16, r))).toEqual([8, 4, 2, 1]);
    for (let n = 16; n <= 2000; n += 13) {
      const s = [n, 1, 2, 3, 4].map((r, i) => (i ? survivorsAfter(n, r) : r));
      for (let i = 1; i < s.length; i++) expect(s[i]!).toBeLessThan(s[i - 1]!);
      expect(s[4]).toBe(1);
    }
  });
  it("les moins puissants tombent ; le tombé le plus fort est le mieux classé", () => {
    const { stay, fall } = cut([c("a", 10), c("b", 40), c("d", 30), c("e", 20)], 2);
    expect(stay.map((x) => x.id)).toEqual(["b", "d"]);
    expect(fall.map((x) => x.id)).toEqual(["e", "a"]);
  });
  it("à égalité : la puissance d'avant, puis l'élève passe devant le guerrier de l'arène", () => {
    expect(cut([c("bot", 50, { bot: true }), c("eleve", 50)], 1).stay[0]!.id).toBe("eleve");
    expect(cut([c("x", 50), c("y", 50, { before: 10 })], 1).stay[0]!.id).toBe("y");
  });
  it("un élève absent tombe, même s'il reste de la place", () => {
    const { stay, fall } = cut([c("la", 0), c("absent", 0, { played: false, before: 900 })], 2);
    expect(stay.map((x) => x.id)).toEqual(["la"]);
    expect(fall.map((x) => x.id)).toEqual(["absent"]);
  });
});

describe("tournoi : guerriers et combattants", () => {
  it("les trois niveaux sont là, et un très fort frappe plus fort qu'un moyen", () => {
    const all = Array.from({ length: 200 }, (_, i) => drawBots(i + 1, 15));
    for (const b of all) { expect(b).toHaveLength(15); expect(new Set(b.map((x) => x.level)).size).toBe(3); }
    const mean = (level: string) => { const p = all.flat().filter((b) => b.level === level).map((b, i) => botAssault(b, i + 1, { questions: 3, difficulty: 1, combo: 0 }).power); return p.reduce((a, b) => a + b, 0) / p.length; };
    expect(mean("FORT")).toBeGreaterThan(mean("MOYEN"));
    expect(mean("TRES_FORT")).toBeGreaterThan(mean("FORT"));
  });
  it("un combattant est toujours le même pour un même numéro ; noms différents dans une arène, dans les deux langues", () => {
    expect(fighterOf(12345)).toEqual(fighterOf(12345));
    for (let i = 1; i <= 50; i++) {
      const seeds = drawFighters(arenaSeed(i, "noms"), 15, [777]);
      expect(new Set(seeds.map((s) => fighterOf(s).name)).size).toBe(15);
      expect(seeds.every((s) => s >= 1 && s <= FIGHTER_SEED_MAX)).toBe(true);
    }
    for (const lang of ["fr", "en"] as const) for (let i = 1; i < 400; i++) { const n = fighterOf(i * 97, lang).name; expect(n).not.toMatch(/bot|undefined/i); expect(n.startsWith(shortName(n))).toBe(true); expect(n.length).toBeLessThanOrEqual(34); }
  });
  it("les noms ne reprennent aucun personnage connu", () => {
    const known = /\b(goku|vegeta|freez|naruto|sasuke|sakura|kakashi|isagi|bachira|nagi|koro|nagisa|karma|gon|killua|kurapika|hisoka|luffy|zoro|ichigo|jiren|beerus)\b/i;
    for (let i = 1; i < 6000; i++) expect(fighterOf(i * 31).name).not.toMatch(known);
  });
  it("l'XP croît avec le parcours et le grand tournoi rapporte plus", () => {
    for (const k of ["QUICK", "WEEKLY"] as const) { const xs = [[16, 0], [8, 1], [4, 2], [2, 3], [1, 4]].map(([r, s]) => tournamentXp(k, r!, s!)); for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeGreaterThan(xs[i - 1]!); }
    expect(tournamentXp("WEEKLY", 1, 4)).toBeGreaterThan(tournamentXp("QUICK", 1, 4));
    expect(ARENA.size).toBe(16); expect(new Rng(1)).toBeTruthy();
  });
});
