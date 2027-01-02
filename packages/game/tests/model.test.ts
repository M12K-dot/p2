import { describe, expect, it } from "vitest";
import { describe as say, endText, markOf, stepPositions, stageFor, sticks, visibleSteps, NARROW, WIDE, type VisualState } from "../src/model";

const base: VisualState = { scene: "portes", title: "Les cinq portes", roundIndex: 2, totalRounds: 5, lives: 2, maxLives: 3, marks: ["ok", "ko"], boss: null, status: "IN_PROGRESS" };

describe("modèle visuel", () => {
  it("répartit les étapes sur la largeur, bornes comprises", () => {
    expect(stepPositions(5, 480)).toEqual([28, 134, 240, 346, 452]);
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
  it("la vie du boss se compte en bâtons, et le dernier ne tombe qu'à zéro", () => {
    expect(sticks(100, 100)).toBe(20); expect(sticks(50, 100)).toBe(10); expect(sticks(85, 100)).toBe(17);
    expect(sticks(1, 200)).toBe(1); expect(sticks(0, 100)).toBe(0); expect(sticks(120, 100)).toBe(20); expect(sticks(10, 0)).toBe(0);
  });
  it("résumé accessible : vies, manches, état", () => {
    expect(say(base)).toBe("Les cinq portes. Vies : 2 sur 3. Manches réussies : 1 sur 2 jouées (5 au total).");
    expect(say({ ...base, status: "WON" })).toContain("Partie gagnée.");
  });
  it("résumé et fin de partie en anglais, avec le nom du boss", () => {
    const boss = { name: "The Lion of Buea", hp: 0, maxHp: 100, phase: "" };
    expect(say({ ...base, lang: "en" })).toBe("Les cinq portes. Hearts: 2 out of 3. Rounds won: 1 out of 2 played (5 in total).");
    expect(endText({ ...base, lang: "en", boss, status: "WON" }, true)).toEqual({ title: "Boss defeated!", note: "The Lion of Buea" });
    expect(endText(base, false).title).toBe("Partie perdue");
  });
  it("un tableau resserré sur téléphone, large ailleurs ; les graduations ne se touchent pas", () => {
    expect(stageFor(215)).toBe(NARROW); expect(stageFor(460)).toBe(WIDE); expect(stageFor(0)).toBe(WIDE);
    for (const st of [NARROW, WIDE]) {
      const xs = stepPositions(8, st.w, 18);
      expect(xs[1]! - xs[0]!).toBeGreaterThanOrEqual(24);
    }
  });
});
