/** Photographie les vignettes, les clés et les images de l'histoire : npx tsx dev/domaine/vignettes.mts <dossier> */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { cle, histoire, panorama, phalene, sceau, vignette } from "../../src/domaine/vignettes";
const MODES = ["le-plan-d-evasion", "la-collecte-d-informations", "le-compte-a-rebours", "le-gardien", "les-ressources-limitees", "le-plan-secret", "la-taupe", "la-porte-interdite", "la-carte-incomplete", "le-sauvetage", "la-double-mission", "la-fausse-sortie", "la-nuit-de-l-evasion", "la-survie-en-foret", "l-evasion-ultime"];
const dir = process.argv[2] ?? "/tmp", put = (svg: string, w: number) => sharp(Buffer.from(svg), { density: 200 }).resize(w).png().toBuffer(); mkdirSync(dir, { recursive: true });
const grid = async (name: string, svgs: string[], cols: number, w: number, h: number) => sharp({ create: { width: cols * (w + 8), height: Math.ceil(svgs.length / cols) * (h + 8), channels: 3, background: "#fff6ea" } }).composite(await Promise.all(svgs.map(async (s, i) => ({ input: await put(s, w), left: (i % cols) * (w + 8), top: Math.floor(i / cols) * (h + 8) })))).png().toFile(`${dir}/${name}.png`);
await grid("vignettes", MODES.map(vignette), 4, 380, 285); await grid("histoire", [0, 1, 2, 3].map((i) => histoire(i, { hair: 3, hairColor: 0, skin: 1, eyes: 2, mark: 0, outfit: 0 })), 2, 600, 450); await grid("cles", [...MODES.map(cle), ...[0, 1, 2, 3].map(sceau), phalene(true), phalene(false)], 7, 130, 130); await grid("panorama", [panorama()], 1, 1200, 420);
