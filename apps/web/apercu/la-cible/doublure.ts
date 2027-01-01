/** Doublure de la scène, pour regarder l'écran dans un navigateur sans carte graphique : des images figées, le même contrat. */
import type { Cible3D, Options3D, Phase, SceneModel } from "../../../../packages/game/src/furtive-3d/types";
export const sait = () => true;
type Lieu = { x: number; y: number; r: number; vu: boolean };
export async function monteCible(el: HTMLElement, m: SceneModel, o: Options3D): Promise<Cible3D> {
  const img = document.createElement("img"); img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block"; el.append(img);
  let ph: Phase = "attente", places: Lieu[] = [], fini = false, pris: number | null = null, model = m; const cote = () => (el.clientWidth > el.clientHeight ? "l" : "p");
  const lieux = async () => { places = (await (await fetch(`images/${cote()}-choix.json`)).json()) as Lieu[]; }, montre = () => { const n = ph === "question" ? "question" : ph === "fin" ? "fin" : "choix", s = `images/${cote()}-${n}.jpg`; if (!img.src.endsWith(s)) img.src = s; };
  for (let k = 1; k <= 5; k++) { await new Promise((r) => setTimeout(r, 120)); o.progres?.(k / 5); } await lieux();
  const ou = () => places.map((p) => ({ x: p.x * el.clientWidth, y: p.y * el.clientHeight, r: p.r * el.clientHeight, vu: p.vu })), pts = () => (model.world as { points: { broken: boolean; locked: boolean }[] }).points;
  const boucle = () => { if (fini) return; montre(); o.onImage(ou().map((p, i) => ({ ...p, vu: p.vu && !pts()[i]!.broken }))); requestAnimationFrame(boucle); }; requestAnimationFrame(boucle);
  const attend = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  return {
    set: (x) => { model = x; }, phase: (p) => { ph = p; }, cadre: () => {}, resize: () => { void lieux(); }, destroy: () => { fini = true; img.remove(); }, entree: () => attend(2500), niveau: () => "moyenne",
    vise: (x, y = 0) => { if (x === null) return (pris = null); const l = ou(); let d0 = 70, b: number | null = null; l.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (p.vu && !pts()[i]!.broken && !pts()[i]!.locked && d < d0) { d0 = d; b = i; } }); pris = b; return pris; },
    play: async (ev, n) => { const l = ou(); for (const e of ev) { const q = l[e.t ?? 0]; if (e.k === "groupe") o.annonce({ sorte: "groupe", n: e.n, x: q!.x, y: q!.y - 90 }); if (e.k === "touche") o.annonce({ sorte: e.s === 0 ? "mien" : "degats", n: e.n, x: q!.x, y: q!.y }); if ((e.k === "riposte" || e.k === "rate") && e.s === 0) o.annonce({ sorte: "rate", x: el.clientWidth / 2, y: el.clientHeight * 0.6 }); if (e.k === "retenue") o.annonce({ sorte: "tenu", x: el.clientWidth / 2, y: el.clientHeight * 0.3 }); if (e.k === "abri") o.annonce({ sorte: "abri", x: el.clientWidth / 2, y: el.clientHeight * 0.6 }); await attend(450); } await attend(900); model = n; },
  };
}
