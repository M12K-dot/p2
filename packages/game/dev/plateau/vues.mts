/** Les images des pages en PNG, pour les regarder : npx tsx dev/plateau/vues.mts <dossier> */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import * as V from "../../src/grand-plateau/vues";

const dir = process.argv[2] ?? "/tmp/vues", put = (n: string, s: string, w: number) => sharp(Buffer.from(s), { density: 150 }).resize(w).png().toFile(`${dir}/${n}.png`); mkdirSync(dir, { recursive: true });
await Promise.all([...Object.entries(V.VUES).map(([k, s]) => put(k, s, 460)), ...[0, 1, 2, 3].map((i) => put(`h${i}`, V.histoire(i, V.PERSONNAGES[0]!), 700)), put("m0", V.MEDAILLE, 700), put("soir", V.decor("soir"), 700)]);
