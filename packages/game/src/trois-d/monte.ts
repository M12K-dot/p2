/// <reference path="./three.d.ts" />
import { lire, type Pieces } from "./lire";
import { REGLAGES, Vigie, devine, type Niveau } from "./qualite";
import { Rendu } from "./rendu";
import type { Modele, SceneVolume } from "./scene";
import type { Options3D, Volume } from "./types";

const garde = new Map<string, Promise<ArrayBuffer>>();
/** Un fichier de l'atelier, demandé une seule fois par visite ; un échec réseau est retenté deux fois. */
function prend(url: string, vu: (octets: number) => void): Promise<ArrayBuffer> {
  const x = garde.get(url); if (x) return x.then((b) => { vu(b.byteLength); return b; });
  const p = (async () => { for (let k = 0; ; k++) { try { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); const b = await r.arrayBuffer(); vu(b.byteLength); return b; } catch (e) { if (k >= 2) { garde.delete(url); throw e; } await new Promise((s) => setTimeout(s, 700 * (k + 1))); } } })(); garde.set(url, p); return p;
}
/** Ce qu'une partie charge et monte. */
export type Montage<M extends Modele, S extends string, D extends string, P extends string = string> = { /** Rôle dans la scène, puis nom du fichier. */ charge: Record<P, string>; /** Poids attendu, en octets : sert à la barre de chargement. */ poids: number; scene(r: Rendu, packs: Record<P, Pieces>, m: M, o: Options3D<S, D>): SceneVolume<M, S, D> };
/** Toutes les scènes d'un univers. */
export type Catalogue<M extends Modele, S extends string = string, D extends string = string> = { /** Dossier dans `public/univers-3d/`. */ univers: string; /** Liste écrite par l'atelier : nom, puis fichier. */ fichiers: Record<string, string>; /** Par mode de jeu. */ modes: Record<string, (m: M) => Montage<M, S, D>> };
/** Écrit un montage sans perdre les noms de ses fichiers. */
export const montage = <M extends Modele, S extends string, D extends string, P extends string>(x: Montage<M, S, D, P>) => x as unknown as Montage<M, S, D>;
/** Charge d'avance les fichiers d'un mode, sans rien monter : pendant l'attente des joueurs. Ce qui dépend d'une partie pas encore tirée attendra. */
export async function precharge<M extends Modele, S extends string, D extends string>(cat: Catalogue<M, S, D>, mode: string, modele: M): Promise<void> { const m = { ...modele, world: (modele as { world?: unknown }).world ?? {} } as M; await Promise.all(Object.values(cat.modes[mode]!(m).charge).map((nom) => (cat.fichiers[nom] ? prend(`/univers-3d/${cat.univers}/${cat.fichiers[nom]}`, () => {}) : null))); }
/**
 * Monte le mode demandé dans `parent` : charge ses fichiers, choisit le niveau d'image, tourne, baisse d'un cran si
 * l'appareil peine, et rend la main à la version dessinée s'il le faut. Ensuite, plus rien n'est demandé au réseau.
 */
export async function monte<M extends Modele, S extends string, D extends string>(parent: HTMLElement, cat: Catalogue<M, S, D>, mode: string, modele: M, o: Options3D<S, D>): Promise<Volume<M>> {
  const m = cat.modes[mode]!(modele);
  let recu = 0; const vu = (n: number) => { recu += n; o.progres?.(Math.min(0.9, recu / m.poids)); }, packs: Record<string, Pieces> = Object.fromEntries(await Promise.all(Object.entries(m.charge).map(async ([role, nom]) => [role, await lire(await prend(`/univers-3d/${cat.univers}/${cat.fichiers[nom]}`, vu))])));
  const canvas = document.createElement("canvas"); canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:none"; canvas.setAttribute("aria-hidden", "true"); parent.appendChild(canvas);
  const petit = Math.min(window.innerWidth, window.innerHeight) < 600, r = new Rendu(canvas, REGLAGES.legere), info = r.gl.getContext(), dbg = info.getExtension("WEBGL_debug_renderer_info"), gpu = String(dbg ? info.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : info.getParameter(info.RENDERER));
  let niveau: Niveau = o.niveau ?? devine(gpu, navigator as never, petit); r.r = REGLAGES[niveau]; r.regle(REGLAGES[niveau]); canvas.dataset.niveau = niveau;
  const s = m.scene(r, packs, modele, o); s.resize(parent.clientWidth, parent.clientHeight); o.progres?.(0.95);
  try { await r.prepare(s.s, s.cam); } catch { /* les nuanceurs se feront à la première image */ } o.progres?.(1);
  const vigie = o.niveau ? null : new Vigie(niveau); let id = 0, avant = performance.now(), fini = false;
  const boucle = (t: number) => { if (fini) return; id = requestAnimationFrame(boucle); const ms = t - avant; avant = t; if (document.hidden) return; s.avance((ms / 1000) * (o.allure?.() ?? 1)); const n = vigie?.image(ms); if (n === "repli") { arrete(); o.onRepli(); } else if (n) { niveau = n; canvas.dataset.niveau = n; r.regle(REGLAGES[n]); } };
  const arrete = () => { if (fini) return; fini = true; cancelAnimationFrame(id); s.detruit(); for (const p of Object.values(packs)) for (const g of Object.values(p.geo)) g.dispose(); canvas.remove(); };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!fini) { fini = true; cancelAnimationFrame(id); canvas.remove(); o.onRepli(); } }); id = requestAnimationFrame(boucle);
  return { set: (x) => s.set(x), play: (e, n) => s.play(e, n), resize: (w, h) => s.resize(w, h), destroy: arrete, phase: (p) => s.phase(p), vise: (v) => s.vise(v), cadre: (b, d, p, l) => s.cadre(b, d, p, l), entree: () => s.entree(), niveau: () => niveau };
}
