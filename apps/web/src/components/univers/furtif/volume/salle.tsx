"use client";
import { useEffect, useImperativeHandle, useRef, type PointerEvent as Doigt, type ReactNode, type Ref } from "react";
import type { SceneEvent, SceneModel, SoundName } from "@p2/game/src/furtive/types";
import type { Annonce, Cible3D, Niveau, Phase, Place } from "@p2/game/src/furtive-3d/types-page";

export type PointVu = { nom: string; /** Lu à voix haute. */ long: string; vie: number; garde: boolean | null; ouvert: boolean; amis: number };
export type SalleRef = { play(events: SceneEvent[], next: SceneModel): Promise<void>; entree(): Promise<void> };
type Props = {
  model: SceneModel; /** La manche n'est pas encore racontée : garde l'image d'avant. */ hold: boolean; phase: Phase; bas: number; droite: number; niveau?: Niveau; points: PointVu[]; vise: number | null; can: boolean;
  dire: (a: Annonce) => string; sound: (n: SoundName) => void; onVise: (at: number) => void; onTire: (at: number) => void; /** Un point touché : viser, ou tirer s'il l'était déjà. */ onTouche: (at: number) => void; onPret: () => void; onProgres: (k: number) => void; onRepli: () => void; children?: ReactNode; ref?: Ref<SalleRef>;
};
/** Doigt posé moins longtemps : on a touché un point. Plus longtemps : on tend l'élastique. */
const APPUI = 150, TENSION = 380;

/** La scène en volume, ses points à viser et le geste : poser le doigt, glisser, relâcher. */
export function Salle(p: Props) {
  const box = useRef<HTMLDivElement>(null), dits = useRef<HTMLDivElement>(null), vis = useRef<HTMLDivElement>(null), boutons = useRef<(HTMLButtonElement | null)[]>([]), h = useRef<Cible3D | null>(null), live = useRef(p), pret = useRef<Promise<void>>(Promise.resolve()), places = useRef<Place[]>([]), geste = useRef<{ id: number; t: number; x: number; y: number; x0: number; y0: number; doigt: boolean; raf: number; pris: number | null; k: number } | null>(null);
  useEffect(() => { live.current = p; const s = h.current; if (!s) return; if (!p.hold) s.set(p.model); s.phase(p.phase); s.cadre(p.bas, p.droite); });
  useEffect(() => {
    const el = box.current!; let parti = false, taille: ResizeObserver | null = null;
    const image = (l: Place[]) => { places.current = l; l.forEach((q, i) => { const b = boutons.current[i]; if (!b) return; b.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`; b.style.setProperty("--r", `${q.r.toFixed(1)}px`); const vu = q.vu && live.current.phase === "choix" ? "oui" : "non"; if (b.dataset.vu !== vu) b.dataset.vu = vu; }); };
    const annonce = (a: Annonce) => { const t = live.current.dire(a), c = dits.current; if (!t || !c) return; const s = document.createElement("span"), b = document.createElement("b"); s.className = `dit ${a.sorte}`; b.textContent = t; s.append(b); s.style.left = `${Math.max(50, Math.min(c.clientWidth - 50, a.x))}px`; s.style.top = `${Math.max(90, Math.min(c.clientHeight - 80, a.y))}px`; c.append(s); setTimeout(() => s.remove(), 2100); while (c.childElementCount > 14) c.firstElementChild!.remove(); };
    const repli = () => { if (!parti) live.current.onRepli(); };
    pret.current = import("@p2/game/src/furtive-3d").then(async ({ monteCible }) => {
      const x = await monteCible(el, live.current.model, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, onPick: () => {}, sound: (n) => live.current.sound(n), onImage: image, annonce, onRepli: repli, niveau: live.current.niveau, progres: (k) => { if (!parti) live.current.onProgres(k); } });
      if (parti) { x.destroy(); return; }
      h.current = x; if (!live.current.hold) x.set(live.current.model); x.phase(live.current.phase); x.cadre(live.current.bas, live.current.droite);
      taille = new ResizeObserver(() => { if (!parti && el.clientWidth > 40 && el.clientHeight > 40) x.resize(el.clientWidth, el.clientHeight); }); taille.observe(el); live.current.onPret();
    }).catch((e) => { console.error(e); repli(); });
    return () => { parti = true; taille?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []);
  // une image figée ne retient jamais la partie plus de vingt secondes
  useImperativeHandle(p.ref, () => { const borne = (x: Promise<void>, ms: number) => Promise.race([x, new Promise<void>((r) => setTimeout(r, ms))]); return { play: async (e, n) => { await pret.current; if (h.current) await borne(h.current.play(e, n), 20_000); }, entree: async () => { await pret.current; if (h.current) await borne(h.current.entree(), 6_000); } }; }, []);

  const montre = (x: number, y: number, t: number, pris: boolean) => { const v = vis.current!; v.dataset.on = ""; v.style.transform = `translate3d(${x}px,${y}px,0)`; v.style.setProperty("--t", t.toFixed(3)); if (pris) v.dataset.pris = ""; else delete v.dataset.pris; };
  const cache = () => { const v = vis.current; if (v) { delete v.dataset.on; delete v.dataset.pris; } };
  const suit = () => { const g = geste.current, s = h.current; if (!g || !s) return; const dt = performance.now() - g.t; if (dt > APPUI) { g.k = Math.min(1, (dt - APPUI) / TENSION); const y = g.y - (g.doigt ? 72 : 0), avant = g.pris; g.pris = s.vise(g.x, y, g.k); if (avant === null && g.k < 0.2) p.sound("elastique"); const q = g.pris === null ? null : places.current[g.pris]; montre(q ? q.x : g.x, q ? q.y : y, g.k, !!q); } g.raf = requestAnimationFrame(suit); };
  const point = (e: Doigt) => { const r = box.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const pose = (e: Doigt) => { if (!p.can || geste.current || (e.pointerType === "mouse" && e.button !== 0)) return; const [x, y] = point(e); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); geste.current = { id: e.pointerId, t: performance.now(), x, y, x0: x, y0: y, doigt: e.pointerType !== "mouse", raf: requestAnimationFrame(suit), pris: null, k: 0 }; };
  const bouge = (e: Doigt) => { const g = geste.current; if (!g || g.id !== e.pointerId) return; [g.x, g.y] = point(e); if (Math.hypot(g.x - g.x0, g.y - g.y0) > 12 && performance.now() - g.t < APPUI) g.t = performance.now() - APPUI; };
  const leve = (e: Doigt, annule = false) => {
    const g = geste.current; if (!g || g.id !== e.pointerId) return; geste.current = null; cancelAnimationFrame(g.raf); cache(); h.current?.vise(null); if (annule || !p.can) return;
    if (performance.now() - g.t > APPUI) { if (g.pris !== null) { if (g.k > 0.55) p.onTire(g.pris); else p.onVise(g.pris); } return; }
    let best = -1, d0 = 64; places.current.forEach((q, i) => { const d = Math.hypot(q.x - g.x, q.y - g.y) - q.r * 0.5; if (q.vu && p.points[i]?.ouvert && d < d0) { d0 = d; best = i; } }); if (best >= 0) p.onTouche(best);
  };
  useEffect(() => () => { if (geste.current) cancelAnimationFrame(geste.current.raf); }, []);
  return (
    <>
      <div ref={box} className="scene" />
      {p.children}
      <div className="gestes" data-gestes data-off={p.can ? undefined : ""} onPointerDown={pose} onPointerMove={bouge} onPointerUp={leve} onPointerCancel={(e) => leve(e, true)} onContextMenu={(e) => e.preventDefault()}>
        {p.points.map((q, i) => (
          <button key={i} ref={(b) => { boutons.current[i] = b; }} type="button" className="point" data-point={i} data-vu="non" data-vise={p.vise === i ? "" : undefined} tabIndex={p.can && q.ouvert ? 0 : -1} disabled={!p.can || !q.ouvert} aria-pressed={p.vise === i} aria-label={q.long} onClick={(e) => { if (e.detail === 0) p.onTouche(i); }}>
            <svg viewBox="0 0 100 100" className="anneau" aria-hidden><circle cx="50" cy="50" r="46" fill="none" stroke="#1d1420" strokeWidth="9" opacity="0.75" /><circle cx="50" cy="50" r="46" fill="none" stroke={q.garde ? "#ff7a5c" : "#ffc61a"} strokeWidth="6" pathLength={100} strokeDasharray={`${Math.max(0, q.vie * 100)} 100`} transform="rotate(-90 50 50)" /></svg>
            <span className="nom">{q.nom}</span>{q.amis ? <span className="amis">{Array.from({ length: Math.min(4, q.amis) }, (_, k) => <i key={k} />)}</span> : null}
          </button>
        ))}
        <div ref={vis} className="viseur" aria-hidden><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="31" fill="none" stroke="#1d1420" strokeWidth="5" opacity="0.5" /><circle className="jauge" cx="50" cy="50" r="31" fill="none" stroke="#ffc61a" strokeWidth="3.500" pathLength={100} transform="rotate(-90 50 50)" /><g className="mors" fill="#fff8e8">{[0, 90, 180, 270].map((a) => <path key={a} d="M46.500 3H53.500L52 20H48Z" transform={`rotate(${a} 50 50)`} />)}</g><circle cx="50" cy="50" r="2.600" fill="#e4361f" /></svg></div>
      </div>
      <div ref={dits} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden />
    </>
  );
}
