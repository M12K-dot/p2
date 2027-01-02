/** Le tableau d'une leçon montre ce que l'élève travaille : jamais une addition en histoire ou en biologie. */
import { expect, it } from "vitest";
import { CEP_CHAPTERS, SECONDAIRE_CHAPTERS } from "@p2/pedagogy/arcade-content";
import { figureOf } from "@/components/figures/figure-of";

const LETTRES = SECONDAIRE_CHAPTERS.map((c) => c.slug);
it("aucune leçon du secondaire écrite en fiches ne tombe sur une figure de maths", () => {
  const MATHS = ["addition", "limite", "integrale", "facteurs", "proportion", "parabole", "etapes", "malin"];
  expect(LETTRES.length).toBeGreaterThan(400);
  expect(LETTRES.filter((s) => MATHS.includes(figureOf(s, "portes")))).toEqual([]);
});
it("chaque matière a plusieurs figures, et le combat a la sienne", () => {
  for (const [m, min] of [["bio", 7], ["svt", 7], ["inf", 6], ["geo", 7], ["his", 4], ["eco", 4], ["len", 4], ["phl", 4]] as const) expect(new Set(LETTRES.filter((s) => s.startsWith(`jeux-${m}-`) && !s.endsWith("boss")).map((s) => figureOf(s))).size, m).toBeGreaterThanOrEqual(min);
  expect(LETTRES.filter((s) => s.endsWith("boss")).every((s) => figureOf(s) === "epreuve")).toBe(true);
  expect(CEP_CHAPTERS.map((c) => c.slug).filter((s) => figureOf(s) === "addition")).toEqual([]);
});
