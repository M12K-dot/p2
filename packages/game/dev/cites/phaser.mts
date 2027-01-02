/**
 * Fait tourner les vraies scènes Phaser des Cités Libres dans Node, sans navigateur :
 *   npx tsx dev/cites/phaser.mts <dossier> [modes|tous] [LxH] [manches] [joueurs]
 * BANC_RECIT=1 : six images du récit d'une manche ; BANC_RATE=moi|tous|juste. Emploie le module canvas de la machine (dom.mts).
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { mountCites } from "../../src/cites-libres";
import { MODES, partie } from "./banc.mjs";
const [dir = "/tmp", only = "tous", size = "390x330", played = "3", count = "0"] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], env = process.env, nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
(globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2; const bad: unknown[] = [], err = console.error; console.error = (...a: unknown[]) => { bad.push(a[0]); err(...a); };
for (const mode of only === "tous" ? MODES : only.split(",")) {
  const g = partie(mode, { count: Number(count), seed: Number(env.BANC_SEED ?? 7), en: env.BANC_LANG === "en", ...(env.BANC_VARIANTE ? { variante: env.BANC_VARIANTE } : {}) }); for (let i = 0; i < Number(played); i++) if (g.round().outcome) break; const parent = box(w, h), sons: string[] = [], scene = await mountCites(parent, g.model(true), { reduced: !!env.BANC_CALME, onPick: () => {}, sound: (n) => { sons.push(n); } }); await nap(1100); writeFileSync(`${dir}/${mode}.png`, png(parent.canvas));
  if (env.BANC_RECIT) { const o = g.round(env.BANC_RATE ?? "juste"), t = Date.now(), done = scene.play(o.events, g.model(!o.outcome)); let over = false; void done.then(() => { over = true; }); for (let i = 0; i < 8 && !over; i++) { await nap(Number(env.BANC_PAS ?? 520)); writeFileSync(`${dir}/${mode}-recit-${i}.png`, png(parent.canvas)); } await done; await nap(400); writeFileSync(`${dir}/${mode}-fin.png`, png(parent.canvas)); console.log(mode, Date.now() - t, "ms", [...new Set(o.events.map((x) => x.k))].join(" "), "|", sons.length, "sons"); }
  scene.destroy();
}
process.exit(bad.length ? 1 : 0);
