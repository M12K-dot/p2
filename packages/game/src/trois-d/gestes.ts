import type { Place, Visee } from "./types";

/**
 * Les gestes du doigt, communs aux univers. Aucun import de Three.js : la page les fait tourner, la scène les montre.
 * Dans tous les cas, toucher brièvement un point le choisit, et le toucher encore le joue : chaque geste a donc son
 * équivalent sans adresse particulière, et au clavier.
 *
 * - `tendre`    : poser, attendre que ça se tende, glisser sur un point, relâcher (fronde, arc, ressort).
 * - `lancer`    : un coup de doigt vers un point (balle, palet, avion de papier).
 * - `glisser`   : saisir un objet et le déposer sur un point (carte, pièce, encre).
 * - `maintenir` : garder le doigt sur un point jusqu'à ce qu'il soit plein (crocheter, pousser, souffler).
 * - `frotter`   : aller et venir sur un point (effacer, écrire, gratter).
 * - `toucher`   : désigner, rien de plus (vote, chemin).
 */
export type SorteGeste = "tendre" | "lancer" | "glisser" | "maintenir" | "frotter" | "toucher";
export type Reglage = { /** ms avant qu'un appui devienne un geste. */ appui: number; /** ms ou pixels pour remplir le geste. */ plein: number; /** Le viseur est au-dessus du doigt, pour ne pas le cacher. */ dessus: number };
export const GESTES: Record<SorteGeste, Reglage> = { tendre: { appui: 150, plein: 380, dessus: 72 }, lancer: { appui: 90, plein: 110, dessus: 0 }, glisser: { appui: 90, plein: 60, dessus: 46 }, maintenir: { appui: 130, plein: 720, dessus: 0 }, frotter: { appui: 110, plein: 620, dessus: 0 }, toucher: { appui: 1e9, plein: 1, dessus: 0 } };
export type Lu = { x: number; y: number; force: number; pris: number | null; /** Le geste vient de commencer. */ debut: boolean; /** Il est allé au bout sans attendre qu'on relâche. */ plein: boolean };
/** `touche` : simple appui. `joue` : le geste est allé au bout. Sinon le point est seulement choisi. */
export type Fin = { at: number; de: number | null; sorte: "touche" | "choisit" | "joue" };

/** Le point le plus proche, s'il est assez près. */
export function proche(l: Place[], x: number, y: number, marge: number, ok: (i: number) => boolean = () => true): number | null { let b: number | null = null, d0 = marge; l.forEach((p, i) => { if (!p.vu || !ok(i)) return; const d = Math.hypot(p.x - x, p.y - y) - p.r * 0.5; if (d < d0) { d0 = d; b = i; } }); return b; }

export class Geste {
  private t0: number; private px: number; private py: number; private long = 0; private parti = false; private vifs: [number, number, number][] = []; private de: number | null = null; private sur: number | null = null; private tenu = 0; private dernier: number; lu: Lu;
  constructor(readonly sorte: SorteGeste, readonly x0: number, readonly y0: number, private doigt: boolean, t: number, private places: () => Place[], private vise: (v: Visee) => number | null) {
    this.t0 = this.dernier = t; this.px = x0; this.py = y0; this.lu = { x: x0, y: y0, force: 0, pris: null, debut: false, plein: false }; if (sorte === "glisser") this.de = proche(places(), x0, y0, 44, (i) => !!places()[i]!.source);
  }
  private get r() { return GESTES[this.sorte]; }
  bouge(x: number, y: number, t: number) {
    this.long += Math.hypot(x - this.px, y - this.py); this.px = x; this.py = y; this.vifs.push([x, y, t]); while (this.vifs.length > 2 && t - this.vifs[0]![2] > 110) this.vifs.shift();
    if (Math.hypot(x - this.x0, y - this.y0) > 12 && t - this.t0 < this.r.appui && this.sorte !== "maintenir") this.t0 = t - this.r.appui;
  }
  /** À chaque image. Rend l'état du geste, ou null tant que ce n'est qu'un appui. */
  image(t: number): Lu | null {
    const dt = t - this.t0, R = this.r, pas = t - this.dernier; this.dernier = t; if (dt <= R.appui) return null; const haut = this.doigt ? R.dessus : 0; let x = this.px, y = this.py - haut, force = 0;
    if (this.sorte === "tendre") force = Math.min(1, (dt - R.appui) / R.plein);
    else if (this.sorte === "lancer") { const dx = this.px - this.x0, dy = this.py - this.y0; force = Math.min(1, Math.hypot(dx, dy) / R.plein); x = this.x0 + dx * 2.1; y = this.y0 + dy * 2.1; }
    else if (this.sorte === "glisser") { if (this.de === null) return null; force = Math.min(1, Math.hypot(this.px - this.x0, this.py - this.y0) / R.plein); }
    const pris = this.vise({ x, y, force: this.sorte === "maintenir" || this.sorte === "frotter" ? this.lu.force : force, x0: this.x0, y0: this.y0 });
    if (this.sorte === "maintenir") { this.tenu = pris !== null && pris === this.sur ? this.tenu + pas : 0; force = Math.min(1, this.tenu / R.plein); }
    if (this.sorte === "frotter") { if (pris === null || pris !== this.sur) this.tenu = this.long; force = Math.min(1, (this.long - this.tenu) / R.plein); }
    this.sur = pris; const debut = !this.parti; this.parti = true; this.lu = { x, y, force, pris, debut, plein: (this.sorte === "maintenir" || this.sorte === "frotter") && force >= 1 }; return this.lu;
  }
  /** Le doigt se lève. */
  lache(t: number): Fin | null {
    const { pris, force } = this.lu; if (!this.parti || t - this.t0 <= this.r.appui) { const at = proche(this.places(), this.px, this.py, 64); return at === null ? null : { at, de: null, sorte: "touche" }; }
    if (pris === null) return null; if (this.sorte === "tendre") return { at: pris, de: null, sorte: force > 0.55 ? "joue" : "choisit" };
    if (this.sorte === "lancer") { const a = this.vifs[0], b = this.vifs.at(-1), v = a && b && b[2] > a[2] ? Math.hypot(b[0] - a[0], b[1] - a[1]) / (b[2] - a[2]) : 0; return { at: pris, de: null, sorte: force > 0.45 && v > 0.25 && b && t - b[2] < 160 ? "joue" : "choisit" }; }
    if (this.sorte === "glisser") return pris === this.de ? null : { at: pris, de: this.de, sorte: "joue" };
    return { at: pris, de: null, sorte: force >= 1 ? "joue" : "choisit" };
  }
}
