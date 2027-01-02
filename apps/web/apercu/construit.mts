/**
 * Construit la copie privée d'un univers : une page seule, sans serveur ni base.
 *   npx tsx apps/web/apercu/construit.mts <univers> <dossier de sortie>
 * L'univers a son dossier ici : `page.tsx` et `copie.json` (titre, texte, dossier des fichiers 3D).
 * IMAGES=<dossier> : des images figées à la place de la 3D, pour regarder l'écran dans un navigateur sans carte graphique.
 */
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build, type Plugin } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { questions } from "./outils/questions.mts";
const [univers = "classe-furtive", sortie = `/tmp/copie-${univers}`] = process.argv.slice(2), ici = dirname(fileURLToPath(import.meta.url)), moi = join(ici, univers), copie = JSON.parse(readFileSync(join(moi, "copie.json"), "utf8")) as { titre: string; texte: string; trois: string; /** Fichiers 3D empruntés à un autre univers : son dossier, puis leurs noms. */ emprunte?: Record<string, string[]> }, web = resolve(ici, ".."), out = resolve(sortie), EXT = process.env.EXT ?? ".bin";
mkdirSync(join(out, "univers-3d"), { recursive: true }); for (const f of readdirSync(out)) if (/\.(js|css|json|html)$/.test(f)) rmSync(join(out, f));
const alias: Plugin = { name: "copie", setup(b) {
  b.onResolve({ filter: /^next\/(link|navigation)$/ }, () => ({ path: join(ici, "outils/liens.tsx") }));
  b.onResolve({ filter: /^@\/app\/actions\/univers$/ }, () => ({ path: join(ici, "outils/arbitre.ts") }));
  if (process.env.IMAGES) { b.onResolve({ filter: new RegExp(`^@p2/game/src/${copie.trois}-3d$`) }, () => ({ path: join(ici, "outils/doublure.ts") })); b.onLoad({ filter: /univers\/volume\/image\.ts$/ }, (a) => ({ contents: readFileSync(a.path, "utf8").replace(/export function saitVolume[\s\S]*$/, "export const saitVolume = () => true;"), loader: "ts" })); }
  b.onResolve({ filter: /^phaser$/ }, () => ({ path: resolve(web, "../../node_modules/phaser/dist/phaser.esm.js") }));
  b.onResolve({ filter: /^server-only$/ }, () => ({ path: "vide", namespace: "vide" })); b.onLoad({ filter: /.*/, namespace: "vide" }, () => ({ contents: "" }));
  b.onLoad({ filter: /globals\.css$/ }, async (a) => ({ contents: (await postcss([tailwind({ base: web, optimize: true })]).process(readFileSync(a.path, "utf8"), { from: a.path })).css, loader: "css", resolveDir: dirname(a.path) }));
} };
const r = await build({ entryPoints: { page: join(moi, "page.tsx") }, outdir: out, bundle: true, splitting: true, format: "esm", minify: true, jsx: "automatic", target: "es2022", plugins: [alias], tsconfig: join(web, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"', EXT: JSON.stringify(EXT) }, loader: { ".woff2": "dataurl", ".woff": "empty", ".ttf": "dataurl" }, metafile: true, logLevel: "error" });
if (process.env.IMAGES) cpSync(process.env.IMAGES, join(out, "images"), { recursive: true });
writeFileSync(join(out, "questions.json"), JSON.stringify(questions()));
for (const f of readdirSync(join(web, "public/univers-3d", copie.trois))) cpSync(join(web, "public/univers-3d", copie.trois, f), join(out, "univers-3d", copie.trois, f.replace(/\.bin$/, EXT)));
for (const [u, noms] of Object.entries(copie.emprunte ?? {})) for (const f of readdirSync(join(web, "public/univers-3d", u))) if (noms.includes(f.split(".")[0]!)) cpSync(join(web, "public/univers-3d", u, f), join(out, "univers-3d", u, f.replace(/\.bin$/, EXT)));
writeFileSync(join(out, "index.html"), `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${copie.titre}</title>
<meta name="claude:search" content="${copie.texte}">
<style>html,body{margin:0;background:#120b16}</style><link rel="stylesheet" href="page.css"></head><body class="min-h-dvh antialiased"><div id="racine"></div><script type="module" src="page.js"></script></body></html>`);
for (const f of readdirSync(out, { recursive: true }).map(String).sort()) { const s = statSync(join(out, f)); if (s.isFile()) console.log(f.padEnd(44), `${Math.round(s.size / 1024)} Ko`, `${Math.round(gzipSync(readFileSync(join(out, f))).length / 1024)} Ko gz`); }
const gros = Object.entries(r.metafile.outputs).map(([k, v]) => [k, Object.entries(v.inputs).sort((a, b) => b[1].bytesInOutput - a[1].bytesInOutput).slice(0, 4).map((x) => `${x[0].split("/").slice(-3).join("/")} ${Math.round(x[1].bytesInOutput / 1024)}`).join(", ")]); for (const g of gros) console.log(...g);
