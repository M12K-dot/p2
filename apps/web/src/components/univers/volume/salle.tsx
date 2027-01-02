"use client";
import { useEffect, useImperativeHandle, useRef, type PointerEvent as Doigt, type ReactNode, type Ref } from "react";
import { rangeur } from "./etiquettes";
import { GESTES, Geste, type SorteGeste } from "@p2/game/src/trois-d/gestes";
import type { Annonce, Fait, Niveau, Options3D, Phase, Place, Volume } from "@p2/game/src/trois-d/types";

/** Un point à toucher, tel que la page le nomme. L'ordre est celui de la scène. */
export type PointVu = { nom: string; /** Lu à voix haute. */ long: string; /** De 0 à 1 : l'anneau se vide. Absent : anneau plein. */ vie?: number; alerte?: boolean; ouvert: boolean; /** Coéquipiers qui le visent aussi. */ amis?: number; /** Sans étiquette : un point parmi beaucoup. */ discret?: boolean; /** Une surface plutôt qu'un point : pas d'anneau tant qu'on ne la vise pas. */ zone?: boolean };
export type SalleRef = { play(faits: Fait[], next: unknown): Promise<void>; entree(): Promise<void> };
export type PropsSalle<M> = {
  /** Charge et monte la scène : `(el, m, o) => import("@p2/game/src/…-3d").then((x) => x.monte…(el, m, o))`. */ monte: (el: HTMLElement, m: M, o: Options3D) => Promise<Volume<M>>;
  model: M; /** La manche n'est pas encore racontée : garde l'image d'avant. */ hold: boolean; niveau?: Niveau; points: PointVu[]; vise: number | null; /** Le geste de ce mode. */ geste: SorteGeste;
  /** Ce qu'on écrit par-dessus l'image ; une chaîne vide : rien. */ dire: (a: Annonce) => string; sound: (n: string) => void; /** Bruits du geste : quand il commence. */ sonGeste?: string;
  /** Range les noms posés sur la scène : entiers, sous l'en-tête, sans se recouvrir. */ range?: boolean; /** Combien de temps au plus un récit peut retenir la partie, en millisecondes ; vingt secondes d'ordinaire. */ patience?: number;
  onVise: (at: number) => void; /** Le geste est allé au bout : on joue ce point. */ onJoue: (at: number, de: number | null) => void; /** Un point simplement touché : le choisir, ou le jouer s'il l'était déjà. */ onTouche: (at: number) => void; onRepli: () => void; /** Le viseur de l'univers, dans un carré de 100 ; sinon quatre mâchoires. */ viseur?: ReactNode;
};
type Props<M> = PropsSalle<M> & { phase: Phase; bas: number; droite: number; /** Part de l'écran que les commandes couvrent pendant le choix. */ panneau?: number; largeur?: number; can: boolean; onPret: () => void; onProgres: (k: number) => void; children?: ReactNode; ref?: Ref<SalleRef> };

const MACHOIRES = <><circle cx="50" cy="50" r="31" fill="none" stroke="var(--v-encre)" strokeWidth="5" opacity="0.5" /><circle className="jauge" cx="50" cy="50" r="31" fill="none" stroke="var(--v-accent)" strokeWidth="3.500" pathLength={100} transform="rotate(-90 50 50)" /><g className="mors" fill="var(--v-clair)">{[0, 90, 180, 270].map((a) => <path key={a} d="M46.500 3H53.500L52 20H48Z" transform={`rotate(${a} 50 50)`} />)}</g><circle cx="50" cy="50" r="2.600" fill="var(--v-vif)" /></>;
/** La scène en volume, ses points à toucher et le geste du mode. Commune à tous les univers. */
export function Salle<M>(p: Props<M>) {
  const box = useRef<HTMLDivElement>(null), dits = useRef<HTMLDivElement>(null), vis = useRef<HTMLDivElement>(null), boutons = useRef<(HTMLButtonElement | null)[]>([]), h = useRef<Volume<M> | null>(null), live = useRef(p), pret = useRef<Promise<void>>(Promise.resolve()), places = useRef<Place[]>([]), geste = useRef<{ id: number; g: Geste; raf: number } | null>(null);
  useEffect(() => { live.current = p; const s = h.current; if (!s) return; if (!p.hold) s.set(p.model); s.phase(p.phase); s.cadre(p.bas, p.droite, p.panneau, p.largeur); });
  useEffect(() => {
    const el = box.current!; let parti = false, taille: ResizeObserver | null = null;
    const noms = live.current.range ? rangeur(el) : null, image = (l: Place[]) => { places.current = l; l.forEach((q, i) => { const b = boutons.current[i]; if (!b) return; b.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`; b.style.setProperty("--r", `${q.r.toFixed(1)}px`); const vu = q.vu && live.current.phase === "choix" ? "oui" : "non"; if (b.dataset.vu !== vu) b.dataset.vu = vu; }); noms?.(boutons.current, l); };
    const annonce = (a: Annonce) => { const t = live.current.dire(a), c = dits.current; if (!t || !c) return; const s = document.createElement("span"), b = document.createElement("b"); s.className = `dit ${a.sorte}`; b.textContent = t; s.append(b); s.style.left = `${Math.max(50, Math.min(c.clientWidth - 50, a.x))}px`; s.style.top = `${Math.max(90, Math.min(c.clientHeight - 80, a.y))}px`; c.append(s); setTimeout(() => s.remove(), Math.max(2100, parseFloat(getComputedStyle(s).animationDuration) * 1000 || 0)); while (c.childElementCount > 14) c.firstElementChild!.remove(); };
    const repli = () => { if (!parti) live.current.onRepli(); };
    pret.current = live.current.monte(el, live.current.model, { reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, sound: (n) => live.current.sound(n), onImage: image, annonce, onRepli: repli, niveau: live.current.niveau, progres: (k) => { if (!parti) live.current.onProgres(k); } }).then((x) => {
      if (parti) { x.destroy(); return; }
      h.current = x; if (!live.current.hold) x.set(live.current.model); x.phase(live.current.phase); x.cadre(live.current.bas, live.current.droite, live.current.panneau, live.current.largeur);
      taille = new ResizeObserver(() => { if (!parti && el.clientWidth > 40 && el.clientHeight > 40) x.resize(el.clientWidth, el.clientHeight); }); taille.observe(el); live.current.onPret();
    }).catch((e) => { console.error(e); repli(); });
    return () => { parti = true; taille?.disconnect(); h.current?.destroy(); h.current = null; };
  }, []);
  // une image figée ne retient jamais la partie plus de vingt secondes (sauf si le mode en demande plus), et une salle fermée ne la retient pas du tout
  const ferme = useRef<() => void>(() => {}), partie = useRef<Promise<void>>(null!); partie.current ??= new Promise<void>((r) => { ferme.current = r; }); useEffect(() => () => ferme.current(), []);
  useImperativeHandle(p.ref, () => { const borne = (x: Promise<void>, ms: number) => Promise.race([x, partie.current, new Promise<void>((r) => setTimeout(r, ms))]); return { play: async (e, n) => { await pret.current; if (h.current) await borne(h.current.play(e, n as M), live.current.patience ?? 20_000); }, entree: async () => { await pret.current; if (h.current) await borne(h.current.entree(), 6_000); } }; }, []);

  const montre = (x: number, y: number, t: number, pris: boolean) => { const v = vis.current!; v.dataset.on = ""; v.style.transform = `translate3d(${x}px,${y}px,0)`; v.style.setProperty("--t", t.toFixed(3)); if (pris) v.dataset.pris = ""; else delete v.dataset.pris; };
  const cache = () => { const v = vis.current; if (v) { delete v.dataset.on; delete v.dataset.pris; } };
  const finit = () => { const g = geste.current; geste.current = null; if (g) cancelAnimationFrame(g.raf); cache(); h.current?.vise(null); return g; };
  const suit = () => {
    const g = geste.current; if (!g || !h.current) return; const l = g.g.image(performance.now());
    if (l) { const q = l.pris === null ? null : places.current[l.pris]; if (l.debut && p.sonGeste) live.current.sound(p.sonGeste); montre(q ? q.x : l.x, q ? q.y : l.y, l.force, !!q); if (l.plein && l.pris !== null) { const at = l.pris; finit(); live.current.onJoue(at, null); return; } }
    g.raf = requestAnimationFrame(suit);
  };
  const point = (e: Doigt) => { const r = box.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const pose = (e: Doigt) => { if (!p.can || geste.current || (e.pointerType === "mouse" && e.button !== 0)) return; const [x, y] = point(e); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); geste.current = { id: e.pointerId, g: new Geste(p.geste, x, y, e.pointerType !== "mouse", performance.now(), () => places.current, (v) => h.current?.vise(v) ?? null), raf: requestAnimationFrame(suit) }; };
  const bouge = (e: Doigt) => { const g = geste.current; if (g?.id === e.pointerId) g.g.bouge(...point(e), performance.now()); };
  const leve = (e: Doigt, annule = false) => {
    const g = geste.current; if (g?.id !== e.pointerId) return; const f = annule || !p.can ? null : g.g.lache(performance.now()); finit(); if (!f || (!p.points[f.at]?.ouvert && f.de === null)) return;
    if (f.sorte === "joue") p.onJoue(f.at, f.de); else if (f.sorte === "choisit") p.onVise(f.at); else p.onTouche(f.at);
  };
  useEffect(() => () => { if (geste.current) cancelAnimationFrame(geste.current.raf); }, []);
  return (
    <>
      <div ref={box} className="scene" />
      {p.children}
      <div className="gestes" data-gestes={p.geste} data-off={p.can ? undefined : ""} onPointerDown={pose} onPointerMove={bouge} onPointerUp={leve} onPointerCancel={(e) => leve(e, true)} onContextMenu={(e) => e.preventDefault()}>
        {p.points.map((q, i) => (
          <button key={i} ref={(b) => { boutons.current[i] = b; }} type="button" className="point" data-point={i} data-vu="non" data-discret={q.discret ? "" : undefined} data-zone={q.zone ? "" : undefined} data-vise={p.vise === i ? "" : undefined} tabIndex={p.can && q.ouvert ? 0 : -1} disabled={!p.can || !q.ouvert} aria-pressed={p.vise === i} aria-label={q.long} onClick={(e) => { if (e.detail === 0) p.onTouche(i); }}>
            <svg viewBox="0 0 100 100" className="anneau" aria-hidden><circle cx="50" cy="50" r="46" fill="none" stroke="var(--v-encre)" strokeWidth="9" opacity="0.75" /><circle cx="50" cy="50" r="46" fill="none" stroke={q.alerte ? "var(--v-alerte)" : "var(--v-accent)"} strokeWidth="6" pathLength={100} strokeDasharray={`${Math.max(0, (q.vie ?? 1) * 100)} 100`} transform="rotate(-90 50 50)" /></svg>
            {q.nom ? <span className="nom">{q.nom}</span> : null}{q.amis ? <span className="amis">{Array.from({ length: Math.min(4, q.amis) }, (_, k) => <i key={k} />)}</span> : null}
          </button>
        ))}
        {p.geste === "toucher" ? null : <div ref={vis} className="viseur" aria-hidden><svg viewBox="0 0 100 100">{p.viseur ?? MACHOIRES}</svg></div>}
      </div>
      <div ref={dits} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden />
    </>
  );
}
export { GESTES };
