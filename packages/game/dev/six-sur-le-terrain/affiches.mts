/** Rend les images fixes (affiches, écussons, façade, histoire, finales) en PNG : npx tsx affiches.mts dossier [filtre] */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import * as A from "../../src/six-sur-le-terrain/affiches";
import { figurant } from "../../src/six-sur-le-terrain/objets";
const [, , dir = "/tmp/affiches", filtre = ""] = process.argv; mkdirSync(dir, { recursive: true });
const moi = { hair: 1, hairColor: 2, skin: 1, eyes: 0, mark: 1, outfit: 3 }, l: [string, string][] = [
  ...A.MODES_SIX.flatMap((m, i): [string, string][] => [[`a${String(i).padStart(2, "0")}-${m}`, A.afficheSix(m)], [`e${String(i).padStart(2, "0")}-${m}`, A.ecusson(m)], [`s${String(i).padStart(2, "0")}-${m}`, A.emblemeSix(m)]]),
  ["f-fr", A.facade(moi, "Six sur le Terrain")], ["f-en", A.facade(moi, "Six on the Court")], ...[0, 1, 2, 3].map((i): [string, string] => [`h${i}`, A.histoireSix(i, moi)]), ["z-gagne", A.finale(moi, true, "la-remontee")], ["z-perdu", A.finale(moi, false, "la-remontee")], ["b-salle", A.banniereSix("le-coach", [moi, 0, 1, 2, 3, 4].map((x) => (typeof x === "number" ? figurant(x) : x)))],
];
await Promise.all(l.filter(([n]) => n.startsWith(filtre)).map(([n, s]) => sharp(Buffer.from(s)).flatten({ background: "#f6f8fb" }).png().toFile(`${dir}/${n}.png`)));
