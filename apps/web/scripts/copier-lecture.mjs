/**
 * Copie dans public/lecture/<version>/ de quoi lire un PDF ou une photo sur le
 * téléphone de l'élève. Tout est servi par P2 : aucun fichier ne vient d'un autre
 * site, et l'épreuve ne quitte pas l'appareil. Le dossier est refait à chaque
 * construction, il n'est pas dans le dépôt.
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const req = createRequire(import.meta.url), here = path.resolve(import.meta.dirname, "..");
const dir = (name) => path.dirname(req.resolve(`${name}/package.json`));
const { LECTURE } = JSON.parse(readFileSync(path.join(here, "src/lib/lecture.json"), "utf8"));
const pdf = dir("pdfjs-dist"), tess = dir("tesseract.js"), core = path.dirname(createRequire(path.join(tess, "package.json")).resolve("tesseract.js-core/package.json"));

const files = [
  [path.join(pdf, "legacy/build/pdf.worker.min.mjs"), "pdf.worker.js"],
  // images des PDF numérisés (JBIG2, JPEG 2000) et polices de base : sans eux, une page scannée se dessine blanche
  ...["wasm", "standard_fonts"].flatMap((d) => readdirSync(path.join(pdf, d)).filter((f) => !/quickjs/i.test(f)).map((f) => [path.join(pdf, d, f), `${d}/${f}`])),
  [path.join(tess, "dist/worker.min.js"), "tesseract.worker.js"],
  ...["", "-simd", "-relaxedsimd"].map((k) => [path.join(core, `tesseract-core${k}-lstm.wasm.js`), `tesseract-core${k}-lstm.wasm.js`]),
  ...["fra", "eng"].map((l) => [path.join(dir(`@tesseract.js-data/${l}`), `4.0.0_best_int/${l}.traineddata.gz`), `${l}.traineddata.gz`]),
];
const root = path.join(here, "public/lecture"), out = path.join(root, LECTURE);
rmSync(root, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const [from, to] of files) { mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); copyFileSync(from, path.join(out, to)); }
console.log(`Lecture des épreuves : ${files.length} fichiers dans public/lecture/${LECTURE}`);
