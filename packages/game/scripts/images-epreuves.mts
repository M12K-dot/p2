/**
 * Images fixes des Trois Épreuves : une vue par mode, quatre heures du val, trois fonds de sentier.
 * Elles sortent des mêmes dessins que les scènes : on les refait après avoir changé un décor.
 *   npx tsx packages/game/scripts/images-epreuves.mts
 */
import { mkdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { Rng, engineOf, fighterOf, shortName, type Topic } from "../../pedagogy/src/index";
import { E, ECHARPES, aplat, brume, corps, courbe, degrade, estampe, filet, lanterne, main, mont, parasol, poser, rond, sapin, svg, tour, type P } from "../src/trois-epreuves/encre";
import { candidat, maitre, type Pose } from "../src/trois-epreuves/personnages";

// les scènes héritent de Phaser, dont on n'a pas besoin ici : seul leur paysage nous intéresse
const vide = "data:text/javascript,export class Scene{};export const Geom={};export const GameObjects={};export default {Scene}";
registerHooks({ resolve: (s, c, next) => (s === "phaser" ? { url: vide, shortCircuit: true } : next(s, c)) });
const { SCENES } = await import("../src/trois-epreuves/scenes"), { dalle } = await import("../src/trois-epreuves/pierres");
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../apps/web/public/univers/trois-epreuves"), only = process.argv[2];
mkdirSync(OUT, { recursive: true });
const ecrire = async (name: string, s: string, w: number) => { if (only && !name.startsWith(only)) return; const r = await sharp(Buffer.from(s), { density: 72 }).resize(w).webp({ quality: 82, effort: 6 }).toFile(`${OUT}/${name}.webp`); console.log(name.padEnd(24), r.width, r.height, `${Math.round(r.size / 1024)} Ko`); };

const topics = ["A", "B", "C", "D", "E", "F"].map((x) => ({ id: `c:${x}`, subject: x, label: x, shapes: ["calculer"] }) as Topic);
function paysage(mode: keyof typeof SCENES, W: number, H: number, tours: number, seed = 7): string {
  const e = engineOf("trois-epreuves", mode)!, r = new Rng(seed), n = e.seats.fill, people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: i % 2 }));
  let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: 0.9, team: e.teams ? p.team : 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant: e.variants[0]!, short: false, week: 0 } as never);
  for (let k = 0; k < tours; k++) { const o = e.resolve(s, people.flatMap((_, i) => (e.active(s, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, r)), score: 1, strength: 1 }] : [])) as never, r); if (o.outcome) break; s = o.state; }
  const scene = Object.create(SCENES[mode].prototype) as { fond(): string }; Object.assign(scene, { W, H, k: 1, res: 1, m: { mode, world: e.view(s, 0), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0 } });
  return scene.fond();
}
const L = Array.from({ length: 6 }, (_, i) => fighterOf(7 * 31 + i * 977).look), bob = (i: number, x: number, y: number, h: number, pose: Pose = "debout", c: string = ECHARPES[0], flip = false) => poser(x + (flip ? 1 : -1) * 0.43 * h, y - 0.96 * h, candidat(L[i % 6]!, pose, c), { s: h / 140, sx: flip ? -1 : 1 });
const chef = (i: 0 | 1 | 2, x: number, y: number, h: number) => poser(x - h / 2, y - h, maitre(i), { s: h / 140 });
/** Ce qu'on pose devant chaque paysage. Le milieu de l'image doit suffire : le médaillon ne garde que lui. */
const DEVANT: Record<keyof typeof SCENES, { tours: number; b: string }> = {
  "examen-ecrit": { tours: 0, b: chef(0, 360, 292, 200) + bob(0, 230, 476, 178, "assis") + bob(1, 360, 484, 184, "assis") + bob(2, 490, 476, 178, "assis") },
  "foret-de-la-mort": { tours: 0, b: bob(0, 262, 470, 172, "course") + bob(1, 364, 484, 186, "course") + bob(2, 470, 470, 172, "course") },
  "parchemins-sacres": { tours: 0, b: bob(0, 292, 470, 190, "victoire") + bob(3, 446, 470, 190, "course", ECHARPES[1], true) },
  eliminatoires: { tours: 0, b: bob(0, 268, 456, 218, "course") + bob(4, 456, 456, 218, "course", ECHARPES[1], true) },
  "tournoi-final": { tours: 0, b: bob(0, 360, 466, 236, "victoire") + bob(3, 196, 460, 158, "debout", ECHARPES[1]) + bob(4, 524, 460, 158, "debout", ECHARPES[3], true) },
  "equipes-de-trois": { tours: 0, b: bob(0, 248, 470, 178, "course") + bob(1, 362, 470, 184, "course") + bob(2, 478, 470, 178, "course") },
  "champ-des-pieges": { tours: 0, b: [[190, 178, 0.72], [306, 178, 0.72], [420, 178, 0.72], [530, 178, 0.72], [150, 270, 0.92], [292, 270, 0.92], [432, 270, 0.92], [570, 270, 0.92]].map(([x, y, s], i) => poser(x! - 61 * s!, y! - 30 * s!, corps(dalle(i * 5 + 3, i === 5 ? E.tendre : E.lin)), { s })).join("") + [[292, 1.35], [456, 1.35]].map(([x, s], i) => poser(x! - 61 * s!, 392, corps(dalle(i + 20, E.tendre)), { s })).join("") + bob(0, 296, 440, 168) + bob(2, 452, 440, 168, "debout", ECHARPES[0], true) },
  "mission-d-infiltration": { tours: 0, b: bob(0, 330, 424, 176, "course") + poser(250, 356, estampe(courbe([[4, 82], [6, 44], [28, 28], [46, 8], [82, 4], [110, 22], [138, 30], [150, 62], [142, 84], [72, 88]]), E.mousse, 4)) },
  "test-de-strategie": { tours: 0, b: bob(0, 292, 474, 206) + bob(1, 432, 474, 206, "debout", ECHARPES[1], true) },
  "mission-de-livraison": { tours: 1, b: bob(0, 270, 468, 196) + bob(1, 452, 468, 196, "debout", ECHARPES[0], true) + poser(302, 270, estampe("M34 8H62C64 15 62 21 60 25C82 34 90 56 85 78C81 97 68 112 60 115H36C28 112 15 97 11 78C6 56 14 34 36 25C34 21 32 15 34 8Z", E.blanc, 3) + aplat("M12 62C30 72 66 72 84 62L85 78C66 88 30 88 11 78Z", "#4a86a8") + filet("M20 48C30 40 36 52 46 45S66 40 76 48", 3.4, "#4a86a8"), { s: 1.24 }) },
  "voile-d-illusion": { tours: 0, b: bob(2, 330, 474, 210) + poser(440, 250, aplat(courbe([[10, 200], [0, 120], [20, 40], [60, 10], [100, 40], [118, 120], [104, 200]]), "#b9a6d8", 0.5)) + `<g opacity="0.55">${bob(2, 498, 468, 200)}</g>` + brume(400, 420, 210, 20, "#d8c8ee", 0.75) },
  "la-grande-promotion": { tours: 0, b: bob(0, 360, 478, 214, "victoire") + bob(1, 224, 470, 142) + bob(4, 498, 470, 142) },
};
for (const [mode, d] of Object.entries(DEVANT) as [keyof typeof SCENES, (typeof DEVANT)["examen-ecrit"]][]) await ecrire(mode, paysage(mode, 720, 480, d.tours).replace(/<\/svg>$/, `${d.b}</svg>`), 720);

type Heure = { ciel: [number, string][]; astre: [number, number, string]; loin: string[]; sol: string[]; arbre: string[]; feu: boolean; brume: string };
/** Le Val des Trois Tours, à quatre heures du jour. */
function val(h: Heure, W = 1200, H = 900): string {
  const r = main(91); let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * h.astre[0], H * h.astre[1], 74, 74), h.astre[2]);
  b += mont(W, H * 0.4, H * 0.2, 4, H, h.loin[0]!, { trait: 3, n: 5 }) + brume(W * 0.02, H * 0.4, W * 0.36, 26, h.brume, 0.85) + brume(W * 0.6, H * 0.35, W * 0.36, 24, h.brume, 0.85) + mont(W, H * 0.52, H * 0.13, 12, H, h.loin[1]!, { trait: 4, n: 6 });
  b += tour(W * 0.2, H * 0.55, 1.9, 3, { feu: h.feu }) + tour(W * 0.52, H * 0.47, 1.5, 3, { feu: h.feu, fanion: E.tendre }) + tour(W * 0.83, H * 0.57, 2.1, 3, { feu: h.feu, fanion: "#5aa9c4" }) + brume(W * 0.06, H * 0.565, W * 0.34, 24, h.brume, 0.95) + brume(W * 0.4, H * 0.49, W * 0.28, 18, h.brume, 0.95) + brume(W * 0.66, H * 0.595, W * 0.34, 26, h.brume, 0.95);
  const col = (y: number, k: number, c: string) => estampe(`M-20 ${y}C${W * 0.2} ${y - 60 * k} ${W * 0.38} ${y + 40 * k} ${W * 0.58} ${y - 10 * k}C${W * 0.76} ${y - 56 * k} ${W * 0.9} ${y + 16 * k} ${W + 20} ${y - 30 * k}V${H + 20}H-20Z`, c, 5);
  b += col(H * 0.67, 1, h.sol[0]!); for (let i = 0; i < 26; i++) { const x = (i / 25) * W + (r() - 0.5) * 30; if (Math.abs(x - W * 0.5) < 90) continue; const y = H * (0.7 + r() * 0.05); b += r() < 0.5 ? sapin(x, y, 100 + r() * 50, h.arbre[0]!) : parasol(x, y, 104 + r() * 40, h.arbre[1]!, i); }
  const sentier = `M${W * 0.46} ${H * 1.02}C${W * 0.7} ${H * 0.93} ${W * 0.3} ${H * 0.86} ${W * 0.46} ${H * 0.78}C${W * 0.56} ${H * 0.73} ${W * 0.52} ${H * 0.7} ${W * 0.505} ${H * 0.665}`; b += col(H * 0.83, 0.8, h.sol[1]!) + filet(sentier, 58, E.encre, 0.9) + filet(sentier, 47, h.sol[2]!);
  for (const [x, y] of [[0.36, 0.87], [0.63, 0.93], [0.6, 0.8]] as const) b += filet(`M${W * x} ${H * y}V${H * y - 74}h22`, 6, E.brun) + poser(W * x + 6, H * y - 78, corps(lanterne(true)), { s: 0.95 });
  for (const [x, y, s] of [[0.03, 1.02, 250], [0.12, 1.04, 200], [0.24, 1.05, 150], [0.97, 1.03, 260], [0.88, 1.05, 210], [0.77, 1.05, 150]] as const) b += x * 100 % 2 < 1 ? parasol(W * x, H * y, s, h.arbre[1]!, s) : sapin(W * x, H * y, s, h.arbre[0]!);
  return svg(W, H, b, { defs: degrade("c", h.ciel) });
}
const HEURES: Record<string, Heure> = {
  val: { ciel: [[0, "#cfe3d8"], [0.35, "#f7e3c0"], [0.6, "#f7eed6"]], astre: [0.7, 0.16, E.papier], loin: [E.celadon, "#8fb9a5"], sol: [E.mousse, E.tendre, E.lin], arbre: [E.pin, E.foret], feu: true, brume: E.blanc },
  aube: { ciel: [[0, "#f3a46a"], [0.3, "#f7cfa4"], [0.6, E.papier]], astre: [0.52, 0.2, "#fff1cf"], loin: ["#c9b98f", "#8fb07f"], sol: [E.mousse, E.tendre, E.lin], arbre: [E.pin, E.mousse], feu: true, brume: E.blanc },
  jour: { ciel: [[0, "#7fbccd"], [0.4, "#cfe6e2"], [0.6, E.papier]], astre: [0.18, 0.13, E.blanc], loin: [E.celadon, "#86b39c"], sol: [E.mousse, E.tendre, E.lin], arbre: [E.pin, E.mousse], feu: false, brume: E.blanc },
  soir: { ciel: [[0, "#22304a"], [0.3, "#5d5684"], [0.52, "#e09a86"]], astre: [0.8, 0.14, "#ffe7c2"], loin: ["#6a6390", "#4b5d7c"], sol: ["#2c5550", "#3d6b5b", "#b9a184"], arbre: ["#17393a", "#28504c"], feu: true, brume: "#c9b9d6" },
};
for (const [n, h] of Object.entries(HEURES)) await ecrire(n, val(h), 1200);

/** Fond d'une étape du sentier : un sol vu de haut, calme au milieu, planté sur les bords. */
function sentier(k: 1 | 2 | 3, W = 1000, H = 1200): string {
  const r = main(120 + k), sol = [["#cfdfae", "#bcd196", "#e4e6bd"], ["#3b6f58", "#2f6552", "#4f8560"], ["#e6c794", "#d9b57c", "#f0d9ae"]][k - 1]!; let b = `<rect width="${W}" height="${H}" fill="${sol[0]}"/>`;
  for (let i = 0; i < 15; i++) b += aplat(rond(r() * W, (i / 14) * H, W * (0.16 + r() * 0.16), H * (0.03 + r() * 0.035), i), sol[1 + (i % 2)]!, 0.75);
  if (k === 1) for (let i = 0; i < 9; i++) { const y = H * (0.05 + i * 0.115); b += filet(`M-20 ${y}C${W * 0.25} ${y - 46} ${W * 0.62} ${y + 46} ${W + 20} ${y - 16}`, 4, "#8bb062", 0.8); }
  if (k === 3) for (let i = 0; i < 5; i++) b += filet(rond(W / 2, H / 2, W * (0.16 + i * 0.13), H * (0.13 + i * 0.12), i), 4, "#c79a5c", 0.6);
  const pts: P[] = []; for (let i = 0; i < 400 && pts.length < (k === 2 ? 96 : 40); i++) { const x = r() * W, y = r() * H * 1.05, bord = Math.abs(x - W / 2) / (W / 2); if (bord < (k === 2 ? 0.34 : 0.62) + r() * 0.2 && r() < 0.86) continue; if (pts.every(([a, c]) => Math.hypot(a - x, c - y) > (k === 2 ? 54 : 74))) pts.push([x, y]); }
  for (const [x, y] of pts.sort((p, q) => p[1] - q[1])) b += k === 3 ? (r() < 0.5 ? filet(`M${x} ${y}V${y - 76}`, 5, E.brun) + estampe(`M${x} ${y - 76}C${x + 18} ${y - 84} ${x + 30} ${y - 66} ${x + 52} ${y - 74}C${x + 46} ${y - 60} ${x + 48} ${y - 52} ${x + 52} ${y - 44}C${x + 30} ${y - 38} ${x + 18} ${y - 54} ${x} ${y - 46}Z`, ECHARPES[Math.floor(r() * 4)]!, 3) : estampe(rond(x, y, 26, 17, Math.round(x)), "#b9a27c", 3)) : r() < 0.55 ? parasol(x, y, 92 + r() * 34, k === 2 ? E.foret : E.mousse, Math.round(x)) : sapin(x, y, 96 + r() * 44, E.pin);
  for (let i = 0; i < 5; i++) b += brume(W * (r() * 0.7 - 0.05), H * (0.1 + i * 0.2), W * (0.2 + r() * 0.16), 20, k === 2 ? E.celadon : E.blanc, k === 2 ? 0.28 : 0.6);
  return svg(W, H, b);
}
for (const k of [1, 2, 3] as const) await ecrire(`sentier-${k}`, sentier(k), 1000);
