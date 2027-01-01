/// <reference path="../trois-d/three.d.ts" />
import type { SceneModel } from "../furtive/types";
import { lire, type Pieces } from "../trois-d/lire";
import { REGLAGES, Vigie, devine, type Niveau } from "../trois-d/qualite";
import { Rendu } from "../trois-d/rendu";
import { CibleScene } from "./cible";
import { FICHIERS } from "./fichiers";
import type { Cible3D, Options3D } from "./types";

export * from "./types";
export type { Niveau } from "../trois-d/qualite";
const BASE = "/univers-3d/", garde = new Map<string, Promise<ArrayBuffer>>();
/** Un fichier de l'atelier, demandé une seule fois par visite ; un échec réseau est retenté. */
function prend(nom: string, vu: (octets: number) => void): Promise<ArrayBuffer> {
  const x = garde.get(nom); if (x) return x.then((b) => { vu(b.byteLength); return b; });
  const p = (async () => { for (let k = 0; ; k++) { try { const r = await fetch(BASE + FICHIERS[nom]); if (!r.ok) throw new Error(`${nom} ${r.status}`); const b = await r.arrayBuffer(); vu(b.byteLength); return b; } catch (e) { if (k >= 2) { garde.delete(nom); throw e; } await new Promise((s) => setTimeout(s, 700 * (k + 1))); } } })(); garde.set(nom, p); return p;
}
/** Vrai si ce téléphone sait dessiner en volume. */
export function sait(): boolean { try { const c = document.createElement("canvas"), g = c.getContext("webgl2", { failIfMajorPerformanceCaveat: false }); if (!g) return false; const ok = !!g.getExtension("EXT_color_buffer_float") || !!g.getExtension("EXT_color_buffer_half_float"); g.getExtension("WEBGL_lose_context")?.loseContext(); return ok; } catch { return false; } }

/** Monte La Cible en volume dans `parent`. Trois fichiers, environ 700 Ko, puis plus rien n'est demandé au réseau. */
export async function monteCible(parent: HTMLElement, m: SceneModel, o: Options3D): Promise<Cible3D> {
  const kind = (m.world as { kind: number }).kind, noms = ["gymnase", "eleves", `automate-${kind}`]; let recu = 0; const vu = (n: number) => { recu += n; o.progres?.(Math.min(0.9, recu / 760_000)); };
  const [salle, eleves, automate] = (await Promise.all(noms.map((n) => prend(n, vu).then(lire)))) as [Pieces, Pieces, Pieces];
  const canvas = document.createElement("canvas"); canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none"; canvas.setAttribute("aria-hidden", "true"); parent.appendChild(canvas);
  const petit = Math.min(window.innerWidth, window.innerHeight) < 600, r = new Rendu(canvas, REGLAGES.legere), info = r.gl.getContext(), dbg = info.getExtension("WEBGL_debug_renderer_info"), gpu = String(dbg ? info.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : info.getParameter(info.RENDERER));
  let niveau: Niveau = o.niveau ?? devine(gpu, navigator as never, petit); r.r = REGLAGES[niveau]; r.regle(REGLAGES[niveau]); canvas.dataset.niveau = niveau;
  const s = new CibleScene(r, { salle, automate, eleves }, m, o); s.resize(parent.clientWidth, parent.clientHeight); o.progres?.(0.95);
  try { await r.prepare(s.s, s.cam); } catch { /* les nuanceurs se feront à la première image */ } o.progres?.(1);
  const vigie = o.niveau ? null : new Vigie(niveau); let id = 0, avant = performance.now(), fini = false;
  const boucle = (t: number) => { if (fini) return; id = requestAnimationFrame(boucle); const ms = t - avant; avant = t; if (document.hidden) return; s.avance(ms / 1000); const n = vigie?.image(ms); if (n === "repli") { arrete(); o.onRepli(); } else if (n) { niveau = n; canvas.dataset.niveau = n; r.regle(REGLAGES[n]); } };
  const arrete = () => { if (fini) return; fini = true; cancelAnimationFrame(id); s.detruit(); canvas.remove(); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!fini) { fini = true; cancelAnimationFrame(id); canvas.remove(); o.onRepli(); } }); id = requestAnimationFrame(boucle);
  return { set: (x) => s.set(x), play: (e, n) => s.play(e, n), resize: (w, h) => s.resize(w, h), destroy: arrete, phase: (p) => s.phase(p), vise: (x, y, t) => s.vise(x, y, t), cadre: (b, d) => s.cadre(b, d), entree: () => s.entree(), niveau: () => niveau };
}
