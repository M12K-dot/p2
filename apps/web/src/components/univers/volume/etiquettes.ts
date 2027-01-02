/**
 * Range les noms posés sur la scène : chacun entier à l'écran, sous l'en-tête, au-dessus des commandes, et sans recouvrir
 * son voisin. Un nom ne quitte sa place que s'il le faut, et du moins possible.
 */
export type Boite = { /** Centre voulu, en pixels. */ x: number; y: number; l: number; h: number };
export type Cadre = { /** Largeur de la scène. */ W: number; /** Bas de l'en-tête. */ haut: number; /** Haut des commandes. */ bas: number; /** Ce qui est écrit sous le titre, d'un bord à l'autre de chaque pancarte, et où elle finit. */ pancartes?: readonly { g: number; d: number; y: number }[] };
const serre = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : v < a ? a : v > b ? b : v), BORD = 4, JEU = 2;
/** Le décalage de chaque nom, dans l'ordre reçu. Deux noms à la même hauteur se départagent par leur ordre : rien ne saute d'une image à l'autre. */
export function ecarte(l: readonly Boite[], c: Cadre): { dx: number; dy: number }[] {
  const cale = (b: Boite) => { b.x = serre(b.x, BORD + b.l / 2, c.W - BORD - b.l / 2); const haut = (c.pancartes ?? []).reduce((y, q) => (b.x + b.l / 2 > q.g && b.x - b.l / 2 < q.d ? Math.max(y, q.y) : y), c.haut); b.y = serre(b.y, haut + b.h / 2, c.bas - b.h / 2); }, p = l.map((b) => ({ ...b })); p.forEach(cale);
  for (let tour = 0, bouge = true; tour < 40 && bouge; tour++) {
    bouge = false;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const a = p[i]!, b = p[j]!, ox = (a.l + b.l) / 2 + JEU - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 + JEU - Math.abs(a.y - b.y); if (ox <= 0.5 || oy <= 0.5) continue; bouge = true;
      // de côté s'il suffit de peu, sinon l'un monte et l'autre descend
      if (ox <= 12 && tour < 9) { const s = (a.x <= b.x ? 1 : -1) * ox * 0.5; a.x -= s; b.x += s; } else { const s = (l[i]!.y - l[j]!.y > 4 ? -1 : 1) * oy * 0.5; const reste = (a.h + b.h) / 2 + JEU; if (s > 0 !== a.y <= b.y && Math.abs(a.y - b.y) > 1) { const m = (a.y + b.y) / 2; a.y = m - (Math.sign(s) * reste) / 2; b.y = m + (Math.sign(s) * reste) / 2; } else { a.y -= s; b.y += s; } }
      cale(a); cale(b);
    }
  }
  return p.map((b, i) => ({ dx: b.x - l[i]!.x, dy: b.y - l[i]!.y }));
}
/** Le même rangement, sur les vrais noms de la page, image après image ; en douceur, pour ne pas sauter. */
export function rangeur(scene: HTMLElement) {
  type Nom = { t: string; l: number; h: number; /** Écart entre le point et le milieu du nom, tel que la feuille de style le pose. */ ox: number; oy: number; x: number; y: number }; const noms = new WeakMap<HTMLElement, Nom>(); let n = 0, cadre: Cadre = { W: 0, haut: 0, bas: 0 };
  return (boutons: readonly (HTMLButtonElement | null)[], places: readonly { x: number; y: number }[]) => {
    const relit = n++ % 15 === 0, s = relit ? scene.getBoundingClientRect() : null;
    if (s) {
      const main = scene.closest("main"), vus = (q: string) => [...(main?.querySelectorAll<HTMLElement>(q) ?? [])].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.top < s.top + s.height * 0.5), c = main?.querySelector<HTMLElement>(".bas")?.getBoundingClientRect();
      cadre = { W: s.width, haut: 3 + vus("header h1, header p").reduce((y, b) => Math.max(y, b.bottom - s.top), 0), bas: (c && c.width > s.width * 0.6 ? c.top - s.top : s.height) - 3, pancartes: vus(".affiche > *, header button").map((b) => ({ g: b.left - s.left, d: b.right - s.left, y: b.bottom - s.top + 3 })) };
    }
    const l: Nom[] = [], es: HTMLElement[] = [], boites: Boite[] = [];
    boutons.forEach((b, i) => {
      const q = places[i], e = b?.dataset.vu === "oui" ? b.querySelector<HTMLElement>(".nom") : null; if (!q || !e) return; const t = e.textContent ?? ""; let m = noms.get(e);
      if (!m || m.t !== t || !m.l || s) { const r = e.getBoundingClientRect(), o = s ?? scene.getBoundingClientRect(), x = m?.x ?? 0, y = m?.y ?? 0; m = { t, l: e.offsetWidth, h: e.offsetHeight, ox: r.left + r.width / 2 - o.left - q.x - x, oy: r.top + r.height / 2 - o.top - q.y - y, x, y }; noms.set(e, m); }
      if (!m.l) return; l.push(m); es.push(e); boites.push({ x: q.x + m.ox, y: q.y + m.oy, l: m.l, h: m.h });
    });
    ecarte(boites, cadre).forEach((d, i) => { const m = l[i]!, x = m.x + (d.dx - m.x) * 0.3, y = m.y + (d.dy - m.y) * 0.3; if (Math.abs(x - m.x) + Math.abs(y - m.y) < 0.05) return; m.x = x; m.y = y; es[i]!.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; });
  };
}
