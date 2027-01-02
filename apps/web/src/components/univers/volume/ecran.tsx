"use client";
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import type { Fait, Phase } from "@p2/game/src/trois-d/types";
import { Salle, type PropsSalle, type SalleRef } from "./salle";
import "./volume.css";

export type EcranRef = { play(faits: Fait[], next: unknown): Promise<void> };
type Props<M> = {
  /** Classe qui pose les couleurs et les lettres de l'univers : voir `volume.css`. */ theme: string; salle: PropsSalle<M>; ref?: Ref<EcranRef>;
  /** L'élève peut agir maintenant, chargement mis à part. */ peut: boolean; /** Une manche se raconte. */ raconte: boolean; /** Son choix est fait, la question arrive. */ suspens?: boolean; finie: boolean;
  /** Ce qui reste en haut pendant toute la partie. */ tete: ReactNode; /** Ce qu'on peut faire, en bas. */ commande: ReactNode; /** En bas, quand on attend les autres. */ attente: ReactNode; /** La question et sa correction ; null : pas de question. */ question: ReactNode | null; ficheRef?: Ref<HTMLDivElement>; fin: ReactNode;
  /** Les mots du décompte ; null : la partie est déjà lancée. */ decompte: readonly string[] | null; onMot?: (i: number, dernier: boolean) => void; onCompte: () => void;
  /** Le récit de la manche, pour qui n'a pas l'image. */ recit: string; /** L'écran d'attente pendant le chargement. */ chargement: (part: number) => ReactNode; onTouche?: (e: KeyboardEvent, can: boolean) => void;
};
const LARGE = "(min-width: 900px) and (min-aspect-ratio: 1/1)";

/**
 * Un jeu en volume, plein écran : la scène, ce qui flotte dessus, la question qui monte dans l'action. Commun à tous
 * les univers ; chacun fournit ses mots, ses commandes, sa question et son thème.
 */
export function EcranVolume<M>(p: Props<M>) {
  const salle = useRef<SalleRef>(null), fiche = useRef<HTMLDivElement>(null), [pret, setPret] = useState(false), [part, setPart] = useState(0), [mot, setMot] = useState<number | null>(null), [large, setLarge] = useState(false), [couvre, setCouvre] = useState(0), commandes = useRef<HTMLElement>(null), [cache, setCache] = useState<[number, number]>([0, 1]), asking = p.question !== null, counting = !!p.decompte;
  useImperativeHandle(p.ref, () => ({ play: async (e, n) => { await salle.current?.play(e, n); } }), []);
  useEffect(() => { const q = window.matchMedia(LARGE), s = () => setLarge(q.matches); s(); q.addEventListener("change", s); return () => q.removeEventListener("change", s); }, []);
  // la caméra sait quelle part de l'écran la question couvre, même quand elle grandit avec la correction
  useEffect(() => { const f = fiche.current; if (!asking || !f) { setCouvre(0); return; } const o = new ResizeObserver(() => setCouvre(Math.min(0.8, f.offsetHeight / window.innerHeight))); o.observe(f); return () => o.disconnect(); }, [asking]);
  // l'entrée dans la salle porte le décompte
  const entre = useRef(false);
  useEffect(() => {
    if (!pret || !p.decompte || entre.current) return; entre.current = true; let vivant = true; const n = p.decompte.length, file = Array.from({ length: n }, (_, i) => setTimeout(() => { if (!vivant) return; setMot(i); p.onMot?.(i, i === n - 1); }, i === 0 ? 350 : 900 + i * 620)), fin = setTimeout(() => { if (vivant) { setMot(null); p.onCompte(); } }, 900 + n * 620); void salle.current?.entree();
    return () => { vivant = false; entre.current = false; file.forEach(clearTimeout); clearTimeout(fin); };
  }, [pret, counting]); // eslint-disable-line react-hooks/exhaustive-deps
  const can = p.peut && pret && !asking && !counting && !p.raconte && !p.finie, phase: Phase = p.finie ? "fin" : counting ? "entree" : p.raconte ? "recit" : asking || p.suspens ? "question" : p.peut ? "choix" : "attente", bas = asking && !large ? couvre || 0.6 : 0, droite = asking && large ? 0.38 : 0;
  // et quelle part les commandes cachent pendant le choix : aucun point à toucher ne reste dessous. Des commandes rangées sur un côté ne cachent rien du bas
  useEffect(() => { const f = commandes.current; if (!can || !f) { setCache([0, 1]); return; } const o = new ResizeObserver(() => { const r = f.getBoundingClientRect(), W = window.innerWidth; setCache(r.left > W * 0.4 || r.right < W * 0.6 ? [0, 1] : [f.offsetHeight / window.innerHeight, Math.min(1, f.offsetWidth / W)]); }); o.observe(f); return () => o.disconnect(); }, [can]);
  return (
    <main className={`volume ${p.theme}`} onKeyDown={(e) => p.onTouche?.(e, can)}>
      <Salle ref={salle} {...p.salle} phase={phase} bas={bas} droite={droite} panneau={cache[0]} largeur={cache[1]} can={can} onPret={() => setPret(true)} onProgres={setPart}><div className="ombre-h" aria-hidden /><div className="ombre-b" aria-hidden style={{ opacity: asking || p.finie ? 0 : 1 }} /></Salle>
      {p.finie ? null : p.tete}
      {can ? <section ref={commandes} className="bas">{p.commande}</section> : null}
      {!can && !asking && !p.raconte && !p.finie && !counting && !p.suspens && !p.peut && pret ? <section className="bas" aria-live="polite">{p.attente}</section> : null}
      <p className="sr-only" aria-live="polite">{p.raconte ? p.recit : ""}</p>
      {asking ? <div ref={(x) => { fiche.current = x; const q = p.ficheRef; if (typeof q === "function") q(x); else if (q) q.current = x; }} className="fiche px-4 pt-5 sm:px-6">{p.question}</div> : null}
      {mot === null || !p.decompte ? null : <p className="compte" aria-live="assertive"><span key={mot}>{p.decompte[mot]}</span></p>}
      {p.finie ? <div className="fin">{p.fin}</div> : null}
      <div className="attente" data-fini={pret ? "" : undefined} aria-hidden={pret}>{p.chargement(part)}</div>
    </main>
  );
}
/** Une jauge en bande : ce qui reste, et ce qui vient de partir. */
export const Bande = ({ part, label, role = "img", couleur }: { part: number; label: string; role?: "img" | "progressbar"; couleur?: string }) => { const l = `calc(${Math.max(0, Math.min(1, part)) * 100}% - 6px)`; return <div className="vie" role={role} aria-label={label} {...(role === "progressbar" ? { "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(part * 100) } : {})}>{role === "img" ? <span className="fuit" style={{ width: l }} /> : null}<span className="reste" style={{ width: l, ...(couleur ? { background: couleur } : {}) }} /></div>; };
/** Flèches : passe d'un point ouvert à l'autre. Rend le nouveau point, ou null si la touche n'est pas une flèche. */
export function auClavier(e: KeyboardEvent, points: { ouvert: boolean }[], vise: number | null): number | null {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input,textarea,select,dialog")) return null; const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0, l = points.flatMap((q, i) => (q.ouvert ? [i] : [])); if (!dir || !l.length) return null;
  e.preventDefault(); const i = l[(Math.max(vise === null ? (dir > 0 ? -1 : l.length) : l.indexOf(vise), -1) + dir + l.length) % l.length]!; document.querySelector<HTMLElement>(`[data-point="${i}"]`)?.focus(); return i;
}
