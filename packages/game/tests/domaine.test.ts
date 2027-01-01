/** Ce que Le Domaine dessine hors de ses scènes : une image entière pour chaque mode, sans trou. */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { cle, gardien, histoire, panorama, phalene, pictogramme, sceau, vignette } from "../src/domaine/vignettes";

const src = readFileSync(new URL("../src/domaine/index.ts", import.meta.url), "utf8"), MODES = [...src.matchAll(/"([a-z-]+)": \(\) => import\("\.\/([a-z]+)"\)/g)].map((m) => [m[1]!, m[2]!] as const);
const whole = (svg: string) => { expect(svg.startsWith("<svg ")).toBe(true); expect(svg.endsWith("</svg>")).toBe(true); expect(svg).not.toMatch(/NaN|undefined|Infinity/); expect((svg.match(/<(path|polygon)/g) ?? []).length).toBeGreaterThan(3); };
describe("Le Domaine", () => {
  it("quinze modes, quinze scènes différentes", () => { expect(MODES).toHaveLength(15); expect(new Set(MODES.map((m) => m[1])).size).toBe(15); for (const [, f] of MODES) expect(existsSync(new URL(`../src/domaine/${f}.ts`, import.meta.url))).toBe(true); });
  it("une vignette et une clé par mode, toutes différentes", () => { for (const draw of [vignette, cle]) { const all = MODES.map(([m]) => draw(m)); all.forEach(whole); expect(new Set(all).size).toBe(15); } });
  it("l'histoire, le panorama, les sceaux, la phalène et la lanterne", () => { for (const i of [0, 1, 2, 3]) { whole(histoire(i, { hair: 1, hairColor: 1, skin: 1, eyes: 1, mark: 0, outfit: 2 })); whole(sceau(i)); } whole(panorama()); whole(phalene(true)); whole(phalene(false, true)); whole(gardien()); whole(gardien(true)); whole(pictogramme("phalene")); });
});
