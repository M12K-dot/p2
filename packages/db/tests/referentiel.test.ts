/**
 * Cohérence du référentiel Cameroun (données statiques, sans base).
 * Le chargement en base et son idempotence sont testés dans rls.test.ts.
 */
import { describe, expect, it } from "vitest";
import { CURRICULA, SOURCES, SUBJECTS } from "../prisma/referentiel/cameroun";

const officialSources = new Set<string>([SOURCES.ARRETE_9482, SOURCES.GCE_O, SOURCES.GCE_A, SOURCES.GCE_CINEMA, SOURCES.MINESEC_PROG_MATH]);

describe("référentiel Cameroun", () => {
  it("couvre CM2 → Terminale et Class 6 → Upper Sixth, dans l'ordre, avec les examens", () => {
    const fr = CURRICULA.find((c) => c.code === "CM-FR")!;
    const en = CURRICULA.find((c) => c.code === "CM-EN")!;
    expect(fr.levels.map((l) => l.code)).toEqual(["CM2", "SIXIEME", "CINQUIEME", "QUATRIEME", "TROISIEME", "SECONDE", "PREMIERE", "TERMINALE"]);
    expect(en.levels.map((l) => l.code)).toEqual(["CLASS_6", "FORM_1", "FORM_2", "FORM_3", "FORM_4", "FORM_5", "LOWER_SIXTH", "UPPER_SIXTH"]);
    for (const c of CURRICULA) expect(c.levels.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // Le Probatoire se passe en Première.
    expect(fr.levels.find((l) => l.examCode === "PROBATOIRE")?.code).toBe("PREMIERE");
    expect(Object.fromEntries(en.levels.filter((l) => l.examCode).map((l) => [l.examCode, l.code])))
      .toEqual({ FSLC: "CLASS_6", GCE_O: "FORM_5", GCE_A: "UPPER_SIXTH" });
  });

  it("toute ligne porte une source, et seules les sources officielles sont marquées vérifiées", () => {
    for (const c of CURRICULA) {
      for (const row of [...c.tracks, ...c.offerings]) {
        expect(row.sourceRef.length).toBeGreaterThan(10);
        if (row.sourceStatus === "VERIFIED") expect(officialSources.has(row.sourceRef)).toBe(true);
      }
    }
  });

  it("ne rattache aucune série à une classe sans source (rien en Seconde)", () => {
    for (const c of CURRICULA) for (const t of c.tracks) expect(t.levels).not.toContain("SECONDE");
  });

  it("chaque référence pointe vers une classe, une série et une matière connues, sans doublon", () => {
    const subjects = new Set(SUBJECTS.map((s) => s.code));
    expect(subjects.size).toBe(SUBJECTS.length);
    for (const c of CURRICULA) {
      const levels = new Set(c.levels.map((l) => l.code));
      const tracks = new Set(c.tracks.map((t) => t.code));
      const seen = new Set<string>();
      for (const o of c.offerings) {
        expect(levels.has(o.level), `${c.code} ${o.level}`).toBe(true);
        if (o.track) expect(tracks.has(o.track), `${c.code} ${o.track}`).toBe(true);
        expect(subjects.has(o.subject), o.subject).toBe(true);
        const key = `${o.level}|${o.track ?? ""}|${o.subject}`;
        expect(seen.has(key), `doublon ${key}`).toBe(false);
        seen.add(key);
      }
    }
  });

  it("reprend exactement les listes du GCE Board (21 matières O Level, 21 A Level avec Cinematic Art)", () => {
    const en = CURRICULA.find((c) => c.code === "CM-EN")!;
    const o = en.offerings.filter((x) => x.level === "FORM_5");
    const a = en.offerings.filter((x) => x.level === "UPPER_SIXTH");
    expect(o).toHaveLength(21);
    expect(a).toHaveLength(21);
    expect(o.find((x) => x.subject === "MATH")?.examSubjectCode).toBe("0570");
    expect(a.find((x) => x.subject === "FURTHER_MATH")?.examSubjectCode).toBe("0775");
  });

  it("reprend les coefficients lus dans l'arrêté pour A1 et A2", () => {
    const fr = CURRICULA.find((c) => c.code === "CM-FR")!;
    const coef = (track: string, subject: string) => fr.offerings.find((x) => x.track === track && x.subject === subject)?.coefficient;
    expect(coef("A1", "GREC")).toBe(3);
    expect(coef("A2", "GREC")).toBeUndefined();
    expect(coef("A2", "LV2")).toBe(3);
    expect(coef("A1", "ANGLAIS")).toBe(4);
    expect(coef("C", "MATH")).toBe(7);
  });
});
