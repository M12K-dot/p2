import { describe, expect, it } from "vitest";
import { bossLook, bossTint, C, describe as say, endText, markOf, SCENES, stepPositions, stageFor, stepY, visibleSteps, NARROW, WIDE, type VisualState } from "../src/model";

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
  it("résumé et fin de partie en anglais, avec le nom du boss", () => {
    const boss = { name: "The Lion of Buea", hp: 0, maxHp: 100, phase: "" };
    expect(say({ ...base, lang: "en" })).toBe("Les cinq portes. Hearts: 2 out of 3. Rounds won: 1 out of 2 played (5 in total).");
    expect(endText({ ...base, lang: "en", boss, status: "WON" }, true)).toEqual({ title: "Boss defeated!", note: "The Lion of Buea" });
    expect(endText(base, false).title).toBe("Partie perdue");
  });
  it("le mont grimpe, les autres décors restent à plat", () => {
    for (const st of [WIDE, NARROW]) {
      const [a, b, c] = [0, 2, 4].map((i) => stepY("mont", i, 5, st.ground));
      expect(a).toBe(st.ground); expect(b!).toBeLessThan(a!); expect(c!).toBeLessThan(b!); expect(c!).toBeGreaterThan(48); // le drapeau reste dans l'image
      for (const k of SCENES) if (k !== "mont") expect(stepY(k, 3, 5, st.ground)).toBe(st.ground);
    }
  });
  it("un plateau resserré sur téléphone, large ailleurs ; les étapes ne se touchent pas", () => {
    expect(stageFor(358)).toBe(NARROW); expect(stageFor(760)).toBe(WIDE); expect(stageFor(0)).toBe(WIDE);
    const xs = stepPositions(5, NARROW.w, 40);
    expect(xs[1]! - xs[0]!).toBeGreaterThanOrEqual(76);
  });
  it("chaque boss garde toujours le même masque ; le Δ reste au Gardien du discriminant", () => {
    expect(bossLook("Le Lion de Waza")).toEqual(bossLook("Le Lion de Waza"));
    expect(bossLook("Le Gardien du discriminant").mouth).toBe(0);
    expect(bossLook("Le Lion de Waza").mouth).toBeGreaterThan(0);
  });
});
