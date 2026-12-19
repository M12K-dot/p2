/**
 * Programmes repris de Prépa CM : classement des 156 fichiers et cohérence du
 * rattachement (données statiques, sans base). Le chargement en base, la
 * relecture obligatoire et les droits sont testés dans rls.test.ts.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SyllabusFile, SyllabusSourceFile } from "@p2/pedagogy";
import { CURRICULA, SUBJECTS } from "../prisma/referentiel/cameroun";
import { IN_SCOPE, NEW_SUBJECTS, OUT_OF_SCOPE, PREPA_CM } from "../prisma/referentiel/programmes-prepa-cm";
import { PROGRAMMES_DIR } from "../prisma/referentiel/seed-programmes";

const files = readdirSync(join(PROGRAMMES_DIR, "syllabus")).map((f) => f.replace(/\.json$/, "")).sort();
const read = (id: string) => SyllabusFile.parse(JSON.parse(readFileSync(join(PROGRAMMES_DIR, "syllabus", `${id}.json`), "utf8")));

describe("programmes Prépa CM", () => {
  it("classe chacun des 156 programmes du dépôt une seule fois : 96 repris, 60 écartés avec une raison", () => {
    const inScope = Object.keys(IN_SCOPE);
    const out = Object.keys(OUT_OF_SCOPE);
    expect(inScope.length + out.length).toBe(PREPA_CM.total);
    expect(new Set([...inScope, ...out]).size).toBe(PREPA_CM.total);
    expect(inScope).toHaveLength(96);
    for (const reason of Object.values(OUT_OF_SCOPE)) expect(reason.length).toBeGreaterThan(20);
  });

  it("copie exactement les programmes repris, tous valides, avec leurs sources", () => {
    expect(files).toEqual(Object.keys(IN_SCOPE).sort());
    const sources = (JSON.parse(readFileSync(join(PROGRAMMES_DIR, "sources", "sources.json"), "utf8")) as unknown[]).map((s) => SyllabusSourceFile.parse(s));
    const codes = new Set(sources.map((s) => s.id));
    for (const id of files) {
      const p = read(id);
      expect(p.id).toBe(id);
      expect(p.official).toBe(false);
      for (const s of p.sourceIds) expect(codes.has(s), `${id} → ${s}`).toBe(true);
    }
  });

  it("rattache chaque programme à une classe, une série ouverte et une matière connues", () => {
    const subjects = new Set([...SUBJECTS.map((s) => s.code), ...NEW_SUBJECTS.map((s) => s.code)]);
    for (const [id, m] of Object.entries(IN_SCOPE)) {
      const cur = CURRICULA.find((c) => c.code === m.curriculum)!;
      const p = read(id);
      expect(p.locale).toBe(cur.language);
      if (m.chapters) expect(m.chapters, id).toHaveLength(p.chapters.length);
      const scopes = [...m.scopes, ...(m.chapters ?? []).flatMap((c) => c.scopes ?? [])];
      for (const s of scopes) {
        expect(cur.levels.some((l) => l.code === s.level), `${id} ${s.level}`).toBe(true);
        if (Array.isArray(s.tracks)) {
          for (const t of s.tracks) expect(cur.tracks.find((x) => x.code === t)?.levels, `${id} ${t}`).toContain(s.level);
        }
      }
      for (const subj of [m.subject, ...(m.chapters ?? []).map((c) => c.subject).filter(Boolean)]) expect(subjects.has(subj!), `${id} ${subj}`).toBe(true);
    }
  });

  it("garde le Probatoire en Première : les chapitres de Première ne visent que la Première", () => {
    const svt = IN_SCOPE["bac-svt-tle"]!;
    expect(svt.chapters!.map((c) => c.scopes![0]!.level)).toEqual(["SECONDE", "PREMIERE", "PREMIERE", "PREMIERE", "TERMINALE", "TERMINALE", "TERMINALE"]);
    expect(IN_SCOPE["premiere-math"]!.scopes).toEqual([{ level: "PREMIERE", tracks: ["C", "D"] }]);
  });
});
