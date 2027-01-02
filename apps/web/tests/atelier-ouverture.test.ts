/** L'ouverture unique de L'Atelier d'Or et son retour : lui seul s'ouvre, une fois, et rien d'existant ne change. */
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ENGINES } from "@p2/pedagogy";
import { openAtelier } from "../../../packages/db/prisma/atelier-d-or-au-deploiement";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { REFUS_ATELIER } from "../src/server/univers/refus-atelier";
import { RULE_TEXT } from "../src/server/univers/service";
import { freshDb } from "./helpers";

const A = "atelier-d-or", OUVERTS = ["classe-furtive", "trois-epreuves", "bureau-des-ombres", "selection", "age-de-l-etincelle", "academie-des-sceaux", "royaume-des-regles", "grand-comptoir", "grand-plateau", "cent-cartes", "domaine", "six-sur-le-terrain"], MODES = Object.keys(ENGINES).filter((k) => k.startsWith(`${A}/`)).length;
let db: PrismaClient;
beforeAll(async () => { db = await freshDb(); await seedUnivers(db); for (const u of OUVERTS) await publishUnivers(db, u); }, 120_000);
afterAll(() => db?.$disconnect());
const autres = async () => JSON.stringify(await db.universe.findMany({ where: { code: { not: A } }, orderBy: { code: "asc" }, include: { modes: { orderBy: { code: "asc" }, include: { versions: true } } } }));
const lui = () => db.universe.findUniqueOrThrow({ where: { code: A }, include: { modes: { orderBy: { code: "asc" }, include: { versions: true } } } });

it("ouvre ses quinze modes, eux seuls, avec leurs règles ; le retour referme tout, et rien ne rouvre ensuite", async () => {
  const id = (await lui()).id, avant = await autres();
  // comme en production : les fiches existent, sans règles ni nom anglais pour cet univers
  await db.playModeVersion.deleteMany({ where: { mode: { universeId: id } } }); await db.playMode.updateMany({ where: { universeId: id }, data: { nameEn: null } });
  await db.playMode.updateMany({ where: { universeId: id, code: "le-jury" }, data: { name: "Le Jury de l'école" } });
  expect(await openAtelier(db)).toEqual({ universes: 0, modes: 0, open: MODES }); expect(MODES).toBe(15);
  const u = await lui(); expect(u.status).toBe("PUBLISHED"); expect(u.modes).toHaveLength(15);
  for (const m of u.modes) { expect(m.status).toBe("PUBLISHED"); expect(m.versions).toHaveLength(1); expect(m.nameEn).toBeTruthy(); }
  expect(u.modes.find((m) => m.code === "le-jury")!.name).toBe("Le Jury de l'école"); expect(await autres()).toBe(avant);
  // le retour simple : l'univers et ses modes en brouillon, rien d'autre
  await db.$transaction([db.universe.update({ where: { code: A }, data: { status: "DRAFT" } }), db.playMode.updateMany({ where: { universeId: id }, data: { status: "DRAFT" } })]);
  expect(await openAtelier(db)).toBe("deja-fait"); const v = await lui(); expect(v.status).toBe("DRAFT"); expect(v.modes.every((m) => m.status === "DRAFT" && m.versions.length === 1)).toBe(true); expect(await autres()).toBe(avant);
  expect(await db.auditLog.count({ where: { action: "universe.publish", metadata: { path: ["via"], equals: "deploiement-atelier-d-or" } } })).toBe(1);
}, 60_000);

it("ses phrases de refus ne prennent la place d'aucune autre, et chacun de ses refus a la sienne", () => {
  const racine = resolve(import.meta.dirname, "../../../packages/pedagogy/src/univers"), lire = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? lire(resolve(d, f.name)) : [resolve(d, f.name)]));
  const codes = (fs: string[]) => new Set(fs.flatMap((f) => [...readFileSync(f, "utf8").matchAll(/RuleError\("([a-z-]+)"/g)].map((m) => m[1]!))), tous = lire(racine), ailleurs = codes(tous.filter((f) => !f.includes(`/${A}/`)));
  for (const k of Object.keys(REFUS_ATELIER)) { expect(ailleurs.has(k), k).toBe(false); expect(RULE_TEXT[k], k).toEqual(REFUS_ATELIER[k]); }
  for (const k of codes(tous.filter((f) => f.includes(`/${A}/`)))) expect(RULE_TEXT[k], k).toBeTruthy();
});
