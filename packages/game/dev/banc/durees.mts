/** Les mêmes récits que banc3d/durees.mts, racontés par la version Classique de La Classe Furtive :  npx tsx dev/banc/durees.mts <fichier.json> */
import { box } from "./dom.mjs";
import { readFileSync } from "node:fs";
import { mountFurtive, type SceneEvent, type SceneModel } from "../../src/furtive";
import { neufFr } from "../../../../apps/web/src/i18n/furtif-neuf";
const l = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { faits: SceneEvent[]; avant: SceneModel; apres: SceneModel; s: number }[], mots = (m: SceneModel): SceneModel => ({ ...m, words: { ...m.words, more: neufFr.scene } }) as SceneModel, t2: number[] = [];
const scene = await mountFurtive(box(390, 330), mots(l[0]!.avant), { reduced: false, onPick: () => {}, sound: () => {} }); await new Promise((x) => setTimeout(x, 1200));
for (const m of l) { scene.set(mots(m.avant)); await new Promise((x) => setTimeout(x, 60)); const t = Date.now(); await scene.play(m.faits, mots(m.apres)); t2.push((Date.now() - t) / 1000); }
const med = (x: number[]) => [...x].sort((a, b) => a - b)[x.length >> 1]!, d = l.map((m, i) => m.s - t2[i]!);
console.log(l[0]!.avant.mode, "Classique médiane", med(t2).toFixed(1), "plus longue", Math.max(...t2).toFixed(1), "| 3D médiane", med(l.map((m) => m.s)).toFixed(1), "plus longue", Math.max(...l.map((m) => m.s)).toFixed(1), "| écart médian", med(d).toFixed(1), "plus grand", Math.max(...d).toFixed(1)); process.exit(0);
