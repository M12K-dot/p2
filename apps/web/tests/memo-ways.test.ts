import { describe, expect, it } from "vitest";
import { alternate, foundIn, mixPick, planOf, ranked, shuffled, type WayLesson } from "@/lib/memo-ways";
import { daysUntil, isDue, moveCard, type Boxes } from "@/lib/leitner";
import { MESSAGES } from "@/i18n/messages";

const lesson = (id: string, slug: string, due = false, mastery: number | null = null): WayLesson => ({ id, name: id, chapter: slug, slug, due, mastery, tips: [], cards: [0, 1, 2].map((i) => ({ id: `${id}.${i}`, skill: id, q: `q${i}`, a: `a${i}` })) });

describe("les cinq façons : choix des leçons", () => {
  const all = [lesson("a", "c1"), lesson("b", "c1", false, 0.9), lesson("c", "c2", false, 0.3), lesson("d", "c3", true, 0.6), lesson("e", "c3")];
  it("propose d'abord ce qui est à revoir, puis le plus fragile, puis le programme", () => {
    expect(ranked(all).map((l) => l.id)).toEqual(["d", "c", "b", "a", "e"]);
    expect(ranked([lesson("a", "c1"), lesson("b", "c1")]).map((l) => l.id)).toEqual(["a", "b"]);
  });
  it("mélange trois chapitres différents, et complète quand il n'y en a pas assez", () => {
    expect(mixPick(all).map((l) => l.id)).toEqual(["d", "c", "b"]);
    expect(mixPick([lesson("a", "c1"), lesson("b", "c1"), lesson("c", "c2")]).map((l) => l.id)).toEqual(["a", "c", "b"]);
    expect(mixPick([lesson("a", "c1")])).toHaveLength(1);
  });
  it("jamais deux fois la même leçon de suite, et chacune revient autant", () => {
    for (const [k, n] of [[2, 6], [3, 6], [3, 5], [2, 1]] as const) {
      const o = alternate(k, n);
      expect(o).toHaveLength(n); expect(o.every((x, i) => x < k && (i === 0 || x !== o[i - 1])), o.join()).toBe(true);
    }
    expect([0, 1, 2].map((x) => alternate(3, 6).filter((y) => y === x).length)).toEqual([2, 2, 2]);
  });
  it("un mélange garde toutes les lignes", () => { for (let i = 0; i < 20; i++) expect(shuffled([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]); });
});

describe("feuille blanche : ce que l'élève a déjà écrit", () => {
  it("reconnaît une réponse malgré les accents, les espaces et les majuscules", () => {
    expect(foundIn("L'aire du triangle : BASE x hauteur, donc Base × Hauteur ÷ 2 !", "base × hauteur ÷ 2")).toBe(true);
    expect(foundIn("le denominateur est en bas", "le dénominateur")).toBe(true);
    expect(foundIn("1000 m dans un km", "1 000 m")).toBe(true);
  });
  it("se tait quand la réponse est trop courte ou prise dans un autre nombre", () => {
    expect(foundIn("il y a 5 choses", "5")).toBe(false);
    expect(foundIn("21000 m", "1 000 m")).toBe(false);
    expect(foundIn("", "base × hauteur ÷ 2")).toBe(false);
  });
});

describe("calendrier", () => {
  const at = (d: number, h: number) => new Date(2027, 0, d, h).getTime();
  it("« demain » veut dire demain matin, pas vingt-quatre heures plus tard", () => {
    const b = moveCard({}, "a.0", true, at(4, 22));
    expect([daysUntil(b["a.0"], at(4, 23)), daysUntil(b["a.0"], at(5, 6)), isDue(b["a.0"], at(5, 6))]).toEqual([1, 0, true]);
    expect(moveCard(b, "a.0", true, at(5, 6))["a.0"]!.b).toBe(2);
    expect(daysUntil(undefined, at(4, 22))).toBeNull();
  });
  it("une leçon entre au calendrier dès sa première carte, et une carte ratée est à reprendre aujourd'hui", () => {
    const l = lesson("a", "c1"); let b: Boxes = {};
    expect(planOf(l, b, at(4, 10))).toBeNull();
    b = moveCard(moveCard(b, "a.0", true, at(4, 10)), "a.1", false, at(4, 10));
    const p = planOf(l, b, at(4, 11))!;
    expect([p.seen, p.next, p.today.map((c) => c.id), [...p.days]]).toEqual([2, 0, ["a.1"], [[1, 1], [0, 1]]]);
  });
});

it("les cinq activités ont leurs textes dans les deux langues, sans français dans l'anglais", () => {
  const flat = (x: unknown): string[] => (typeof x === "string" ? [x] : typeof x === "function" ? [String((x as (...a: unknown[]) => unknown)(2, 3))] : Array.isArray(x) ? x.flatMap(flat) : Object.values(x as object).flatMap(flat));
  for (const s of flat(MESSAGES.en.memo.ways)) expect(s, s).not.toMatch(/[éèàçœ«»]|\b(le|la|les|une|des|dans|leçon)\b/i);
  expect(flat(MESSAGES.fr.memo.ways).length).toBe(flat(MESSAGES.en.memo.ways).length);
});
