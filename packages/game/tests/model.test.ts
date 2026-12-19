import { describe, expect, it } from "vitest";
import { bossTint, C, describe as say, markOf, stepPositions, visibleSteps, type VisualState } from "../src/model";

const base: VisualState = { scene: "portes", title: "Les cinq portes", roundIndex: 2, totalRounds: 5, lives: 2, maxLives: 3, marks: ["ok", "ko"], boss: null, status: "IN_PROGRESS" };

describe("modèle visuel", () => {
  it("répartit les étapes sur la largeur, bornes comprises", () => {
    expect(stepPositions(5, 720)).toEqual([56, 208, 360, 512, 664]);
    expect(stepPositions(1, 720)).toEqual([360]);
    expect(stepPositions(0, 720)).toEqual([]);
  });
  it("marque une manche selon le score et la vie perdue", () => {
    expect(markOf(1, false)).toBe("ok");
    expect(markOf(0.6, false)).toBe("partial");
    expect(markOf(0, true)).toBe("ko");
  });
  it("boss : la piste s'allonge avec les manches supplémentaires", () => {
    const b = { ...base, scene: "boss" as const, boss: { name: "G", hp: 40, maxHp: 100, phase: "Colère" }, marks: ["ok", "ok", "ko", "ok", "ok", "ok"] as const, roundIndex: 6 };
    expect(visibleSteps({ ...b, marks: [...b.marks] })).toBe(7);
    expect(visibleSteps(base)).toBe(5);
  });
  it("le boss change de couleur quand il faiblit", () => {
    expect(bossTint(100, 100)).toBe(C.ndop500);
    expect(bossTint(50, 100)).toBe(C.laterite500);
    expect(bossTint(10, 100)).toBe(C.piment500);
  });
  it("résumé accessible : vies, manches, état", () => {
    expect(say(base)).toBe("Les cinq portes. Vies : 2 sur 3. Manches réussies : 1 sur 2 jouées (5 au total).");
    expect(say({ ...base, status: "WON" })).toContain("Partie gagnée.");
  });
});
