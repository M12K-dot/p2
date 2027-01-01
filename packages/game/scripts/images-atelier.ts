/** Écrit les images fixes de L'Atelier d'Or dans le site : npx tsx scripts/images-atelier.ts [dossier] */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ARRIVEE, MUR, VUES } from "../src/atelier-d-or/vues";

const out = process.argv[2] ?? resolve(import.meta.dirname, "../../../apps/web/public/univers/atelier-d-or"); mkdirSync(out, { recursive: true });
let n = 0; const put = (name: string, s: string) => { n += s.length; writeFileSync(resolve(out, `${name}.svg`), s); };
for (const [k, f] of Object.entries(VUES)) put(k, f());
ARRIVEE.forEach((f, i) => put(`arrivee-${i + 1}`, f()));
put("mur", MUR());
console.log(`${Object.keys(VUES).length + ARRIVEE.length + 1} images, ${Math.round(n / 1024)} Ko`);
