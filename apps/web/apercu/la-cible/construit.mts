/** Construit la copie : un script, le moteur 3D à part, une feuille de style, les questions et les fichiers de la salle. */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, type Plugin } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { questions } from "./questions.mts";
const ici = dirname(fileURLToPath(import.meta.url)), web = resolve(ici, "../.."), out = resolve(process.argv[2] ?? "/tmp/copie-cible"), EXT = process.env.EXT ?? ".bin";
mkdirSync(join(out, "univers-3d"), { recursive: true }); for (const f of readdirSync(out)) if (/\.(js|css|json|html)$/.test(f)) rmSync(join(out, f));
const alias: Plugin = { name: "copie", setup(b) {
  b.onResolve({ filter: /^next\/(link|navigation)$/ }, () => ({ path: join(ici, "liens.tsx") }));
  b.onResolve({ filter: /^@\/app\/actions\/univers$/ }, () => ({ path: join(ici, "serveur.ts") }));
  if (process.env.IMAGES) { b.onResolve({ filter: /^@p2\/game\/src\/furtive-3d$/ }, () => ({ path: join(ici, "doublure.ts") })); b.onLoad({ filter: /volume\/image\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8").replace(/export function saitVolume[\s\S]*$/, "export const saitVolume = () => true;"), loader: "ts" })); }
  b.onResolve({ filter: /^phaser$/ }, () => ({ path: resolve(web, "../../node_modules/phaser/dist/phaser.esm.js") }));
  b.onResolve({ filter: /^server-only$/ }, () => ({ path: "vide", namespace: "vide" })); b.onLoad({ filter: /.*/, namespace: "vide" }, () => ({ contents: "" }));
  b.onLoad({ filter: /globals\.css$/ }, async (a) => ({ contents: (await postcss([tailwind({ base: web, optimize: true })]).process(readFileSync(a.path, "utf8"), { from: a.path })).css, loader: "css", resolveDir: dirname(a.path) }));
} };
const r = await build({ entryPoints: { page: join(ici, "page.tsx") }, outdir: out, bundle: true, splitting: true, format: "esm", minify: true, jsx: "automatic", target: "es2022", plugins: [alias], tsconfig: join(web, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"', EXT: JSON.stringify(EXT) }, loader: { ".woff2": "dataurl", ".woff": "empty", ".ttf": "dataurl" }, metafile: true, logLevel: "error" });
if (process.env.IMAGES) cpSync(process.env.IMAGES, join(out, "images"), { recursive: true });
writeFileSync(join(out, "questions.json"), JSON.stringify(questions()));
for (const f of readdirSync(join(web, "public/univers-3d"))) cpSync(join(web, "public/univers-3d", f), join(out, "univers-3d", f.replace(/\.bin$/, EXT)));
writeFileSync(join(out, "index.html"), `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>La Cible, essai en 3D</title>
<meta name="claude:search" content="Jeu éducatif en 3D dans le navigateur. On vise du doigt les points faibles d'un automate dans un gymnase la nuit, on répond à une question d'école, et la bonne réponse déclenche le tir. Copie d'essai, avec des élèves inventés.">
<style>html,body{margin:0;background:#120b16}</style><link rel="stylesheet" href="page.css"></head><body class="min-h-dvh antialiased"><div id="racine"></div><script type="module" src="page.js"></script></body></html>`);
for (const f of readdirSync(out, { recursive: true }).map(String).sort()) { const s = statSync(join(out, f)); if (s.isFile()) console.log(f.padEnd(44), `${Math.round(s.size / 1024)} Ko`, `${Math.round(gzipSync(readFileSync(join(out, f))).length / 1024)} Ko gz`); }
const gros = Object.entries(r.metafile.outputs).map(([k, v]) => [k, Object.entries(v.inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 4).map((x) => `${x[0].split("/").slice(-3).join("/")} ${Math.round(x[1].bytesInOutput / 1024)}`).join(", ")]); for (const g of gros) console.log(...g);
