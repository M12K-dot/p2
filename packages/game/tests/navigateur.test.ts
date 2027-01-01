/**
 * Ce qui part dans le navigateur ne doit jamais tirer tout `@p2/pedagogy` : 20 Mo d'exercices et les
 * générateurs qui connaissent les réponses. On y prend des types, ou `@p2/pedagogy/client`.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : []));
const heavy = (src: string) => [...src.matchAll(/^(import|export)\s+(?!type\b)[^;]*?from\s+"@p2\/pedagogy(?:\/arcade-content)?"/gm)].map((m) => m[0]);

describe("poids du navigateur", () => {
  it("aucune scène ne charge les exercices", () => {
    const all = files(join(__dirname, "../src"));
    expect(all.length).toBeGreaterThan(50);
    expect(all.filter((f) => heavy(readFileSync(f, "utf8")).length)).toEqual([]);
  });
  it("aucun écran ne charge les exercices", () => {
    const all = files(join(__dirname, "../../../apps/web/src")).map((f) => [f, readFileSync(f, "utf8")] as const).filter(([, s]) => /^["']use client["']/.test(s.trimStart()));
    expect(all.length).toBeGreaterThan(30);
    expect(all.filter(([, s]) => heavy(s).length).map(([f]) => f)).toEqual([]);
  });
  it("la garde voit bien un import fautif", () => {
    expect(heavy('import { bat, type X } from "@p2/pedagogy";')).toHaveLength(1);
    expect(heavy('import type { X } from "@p2/pedagogy";\nimport { bat } from "@p2/pedagogy/client";')).toHaveLength(0);
  });
});
