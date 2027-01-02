/** Les images des pages, en planche : npx tsx dev/cites/vues.mts <dossier> */
import { writeFileSync } from "node:fs"; import sharp from "sharp";
import { VUES, archipel, histoire, tampon } from "../../src/cites-libres/vues"; import { inconnu } from "../../src/cites-libres/gens";
const dir = process.argv[2] ?? "/tmp", all: [string, string][] = [...Object.entries(VUES), ["soir", archipel()], ["aube", archipel("aube")], ["nuit", archipel("nuit")], ...[0, 1, 2, 3].map((i): [string, string] => [`h${i}`, histoire(i, inconnu(3))]), ["tampon", tampon(2, "plume")]];
for (const [k, svg] of all) { writeFileSync(`${dir}/${k}.svg`, svg); await sharp(Buffer.from(svg), { density: 144 }).png().toFile(`${dir}/${k}.png`); console.log(k, (svg.length / 1024).toFixed(0), "Ko"); }
