/**
 * Fabrique les fichiers 3D d'un univers : `npm run atelier -w @p2/game -- <univers> [fichier ...]` (gcc nécessaire).
 * L'univers a son dossier ici, avec un `index.ts` qui exporte FICHES ; les fichiers vont dans
 * `apps/web/public/univers-3d/<univers>/` et leur liste dans `src/<univers>-3d/fichiers.ts`.
 * Chaque fichier porte l'empreinte de son contenu : le téléphone le garde, et une nouvelle version a un nouveau nom.
 */
import { createHash } from "node:crypto"; import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
import type { Fiche } from "./fiche"; import { range } from "./paquet";
const [univers = "furtive", ...quoi] = process.argv.slice(2), ici = (x: string) => fileURLToPath(new URL(x, import.meta.url)), OUT = ici(`../../../apps/web/public/univers-3d/${univers}/`), LISTE = ici(`../src/${univers}-3d/fichiers.ts`);
const { FICHES } = (await import(ici(`./${univers}/index.ts`))) as { FICHES: Record<string, Fiche> }, inconnus = quoi.filter((x) => !FICHES[x]); if (inconnus.length) throw new Error(`Fichier inconnu : ${inconnus.join(", ")}. Il y a : ${Object.keys(FICHES).join(", ")}.`);
mkdirSync(OUT, { recursive: true }); mkdirSync(ici(`../src/${univers}-3d/`), { recursive: true });
for (const [nom, f] of Object.entries(FICHES)) {
  if (quoi.length && !quoi.includes(nom)) continue; const t = `/tmp/atelier-${univers}-${nom}-${process.pid}.bin`, { jeu, plus } = f(); console.log(range(jeu, t, plus)); const b = readFileSync(t), h = createHash("sha256").update(b).digest("hex").slice(0, 10);
  for (const x of readdirSync(OUT)) if (x.split(".")[0] === nom) rmSync(OUT + x); writeFileSync(`${OUT}${nom}.${h}.bin`, b); rmSync(t);
}
// la liste suit le dossier : plusieurs fabrications peuvent tourner ensemble
const faits = Object.fromEntries(readdirSync(OUT).filter((x) => x.endsWith(".bin")).map((x) => [x.split(".")[0]!, x])), L2 = `${LISTE}.${process.pid}`;
writeFileSync(L2, `/** Écrit par \`atelier/fabrique.mts\` : ne pas corriger à la main. */\nexport const FICHIERS: Record<string, string> = {\n${Object.keys(faits).sort().map((k) => `  "${k}": "${faits[k]}",`).join("\n")}\n};\n`); renameSync(L2, LISTE);
