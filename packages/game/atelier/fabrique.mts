/**
 * Fabrique les fichiers 3D de La Cible : `npm run atelier -w @p2/game` (gcc nécessaire, environ deux minutes).
 * Chaque fichier porte l'empreinte de son contenu : le téléphone le garde, et une nouvelle version a un nouveau nom.
 *   tsx atelier/fabrique.mts [salle|eleves|0|1|2|3 ...]
 */
import { createHash } from "node:crypto"; import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
import { AUTOMATES } from "./automates"; import { eleves } from "./eleves"; import { POURSUITE, eclaire, gymnase } from "./gymnase"; import { ombres, range } from "./paquet";
const OUT = fileURLToPath(new URL("../../../apps/web/public/univers-3d/", import.meta.url)), LISTE = fileURLToPath(new URL("../src/furtive-3d/fichiers.ts", import.meta.url)); mkdirSync(OUT, { recursive: true });
const quoi = process.argv.slice(2), veut = (k: string) => !quoi.length || quoi.includes(k);
const ecrit = (nom: string, f: (fichier: string) => string) => { const t = `/tmp/atelier-${nom}-${process.pid}.bin`; console.log(f(t)); const b = readFileSync(t), h = createHash("sha256").update(b).digest("hex").slice(0, 10), n = `${nom}.${h}.bin`; for (const x of readdirSync(OUT)) if (x.startsWith(`${nom}.`)) rmSync(OUT + x); writeFileSync(OUT + n, b); rmSync(t); };
if (veut("salle")) ecrit("gymnase", (t) => { const j = gymnase(); ombres(j, 0.7, null, 196); eclaire(j, 320); return range(j, t, { lampe: POURSUITE }); });
if (veut("eleves")) ecrit("eleves", (t) => { const j = eleves(); ombres(j, 0.35, null, 196); return range(j, t); });
AUTOMATES.forEach((f, k) => { if (veut(String(k))) ecrit(`automate-${k}`, (t) => { const j = f(); ombres(j, 0.8, 0, 196); return range(j, t); }); });
// la liste suit le dossier : plusieurs fabrications peuvent tourner ensemble
const faits = Object.fromEntries(readdirSync(OUT).filter((x) => x.endsWith(".bin")).map((x) => [x.split(".")[0]!, x]));
const L2 = `${LISTE}.${process.pid}`; writeFileSync(L2, `/** Écrit par \`atelier/fabrique.mts\` : ne pas corriger à la main. */\nexport const FICHIERS: Record<string, string> = {\n${Object.keys(faits).sort().map((k) => `  "${k}": "${faits[k]}",`).join("\n")}\n};\n`); renameSync(L2, LISTE);
