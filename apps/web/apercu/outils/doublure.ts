/** Doublure d'une scène, pour regarder l'écran dans un navigateur sans carte graphique : des images figées du banc, le même contrat. */
import type { Fait, Options3D, Phase, Place, Visee, Volume } from "../../../../packages/game/src/trois-d/types";
type M = { mode: string; world: unknown };
async function double(el: HTMLElement, m: M, o: Options3D): Promise<Volume<M>> {
  const img = document.createElement("img"); img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block"; el.append(img);
  let ph: Phase = "attente", places: Place[] = [], fini = false; const cote = () => (el.clientWidth > el.clientHeight ? "l" : "p"), base = `images/${m.mode}-`;
  const lieux = async () => { places = (await (await fetch(`${base}${cote()}-choix.json`)).json()) as Place[]; }, montre = () => { const n = ph === "question" ? "question" : ph === "fin" ? "fin" : "choix", s = `${base}${cote()}-${n}.jpg`; if (!img.src.endsWith(s)) img.src = s; };
  for (let k = 1; k <= 5; k++) { await new Promise((r) => setTimeout(r, 120)); o.progres?.(k / 5); } await lieux();
  const ou = () => places.map((p) => ({ ...p, x: p.x * el.clientWidth, y: p.y * el.clientHeight, r: p.r * el.clientHeight })), boucle = () => { if (fini) return; montre(); o.onImage(ou()); requestAnimationFrame(boucle); }; requestAnimationFrame(boucle); const attend = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  return {
    set: () => {}, phase: (p) => { ph = p; }, cadre: () => {}, resize: () => { void lieux(); }, destroy: () => { fini = true; img.remove(); }, entree: () => attend(2500), niveau: () => "moyenne",
    vise: (v: Visee | null) => { if (!v) return null; let d0 = 70, b: number | null = null; ou().forEach((p, i) => { const d = Math.hypot(p.x - v.x, p.y - v.y); if (p.vu && d < d0) { d0 = d; b = i; } }); return b; },
    play: async (ev: Fait[]) => { for (const e of ev) { const q = ou()[e.t ?? 0] ?? { x: el.clientWidth / 2, y: el.clientHeight / 2 }; if (/^rate|-rate$/.test(e.k) && e.s === 0) o.annonce({ sorte: "rate", x: el.clientWidth / 2, y: el.clientHeight * 0.6 }); else if (e.k === "retenue") o.annonce({ sorte: "tenu", x: el.clientWidth / 2, y: el.clientHeight * 0.3 }); else if (e.n) o.annonce({ sorte: e.s === 0 ? "mien" : "degats", n: e.n, x: q.x, y: q.y }); await attend(350); } await attend(900); },
  };
}
// le nom de la fonction change d'un univers à l'autre
export { double as monteFurtif, double as monteSelection, double as monteUnivers };
export { double as monteAcademie };
