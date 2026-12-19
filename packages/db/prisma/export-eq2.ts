/** Écrit le chapitre de référence au format p2.chapter/1 (contenu/…/equations-second-degre.json). */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { ChapterPackage, eq2Package } from "@p2/pedagogy";

const out = resolve(import.meta.dirname, "../../../contenu/cm-fr/seconde/math/equations-second-degre.json");
const pkg = ChapterPackage.parse(eq2Package());
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`Écrit : ${out}`);
