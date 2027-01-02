/** Les phrases de refus de tous les univers finissent dans une seule table : un code du Plateau ne doit servir à personne d'autre. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { REFUS_PLATEAU } from "@/server/univers/refus-plateau";

const RULES = join(__dirname, "../../../packages/pedagogy/src/univers"), TEXTS = join(__dirname, "../src/server/univers"), codes = Object.keys(REFUS_PLATEAU);
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : []; });
/** Les codes de la liste qu'un fichier écrit entre guillemets, ou comme clé d'une table de phrases. */
const used = (text: string, list: readonly string[]) => list.filter((c) => text.includes(`"${c}"`) || new RegExp(`(^|[\\s,{])${c}: \\[`, "m").test(text));
const taken = (list: readonly string[]) => [...files(RULES), ...files(TEXTS)].filter((p) => !/grand-plateau|refus-plateau/.test(p)).flatMap((p) => used(readFileSync(p, "utf8"), list).map((c) => `${c} : ${p.split("/").slice(-2).join("/")}`));

it("aucun code du Plateau n'appartient déjà à un autre univers ou aux règles communes", () => { expect(codes.length).toBeGreaterThan(20); expect(taken(codes)).toEqual([]); });
it("la garde voit bien un code réutilisé, comme le refus général", () => { expect(taken(["invalide"]).length).toBeGreaterThan(0); expect(taken(["deja-brise"])).not.toEqual([]); });
it("chaque refus lancé par ses règles a sa phrase, dans les deux langues", () => {
  const own = files(join(RULES, "grand-plateau")).map((p) => readFileSync(p, "utf8")).join("\n"), thrown = new Set([...own.matchAll(/RuleError\("([a-z-]+)"\)|refuse\([^;]*?,\s*"([a-z-]+)"\)/g)].map((m) => m[1] ?? m[2]!));
  expect(thrown.size).toBeGreaterThan(15); expect([...thrown].filter((c) => c !== "invalide" && !codes.includes(c))).toEqual([]); expect(codes.filter((c) => !own.includes(`"${c}"`))).toEqual([]);
  for (const [fr, en] of Object.values(REFUS_PLATEAU)) { expect(fr).toMatch(/^[A-ZÀ-Ý].*\.$/); expect(en).toMatch(/^[A-Z].*\.$/); expect(en).not.toBe(fr); }
});
