/** La copie d'un univers : un seuil où choisir son jeu et le son, puis la vraie page de partie. */
import { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { LocaleProvider } from "../../src/i18n/client";
import type { MatchView } from "../../src/server/univers/service";
import { charge, ouvre, vue, type Univers } from "./arbitre";
import { relance } from "./liens";

declare const EXT: string;
// la page interroge le site pendant qu'un élève attend : la copie lui répond de mémoire
const reseau = window.fetch.bind(window);
window.fetch = async (u, o) => { const s = String(u instanceof Request ? u.url : u); if (s.includes("/api/parties/")) { const v = Number(/v=(\d+)/.exec(s)?.[1] ?? -1), x = vue(); return x.version === v ? new Response(null, { status: 204 }) : Response.json(x); } const f = /univers-3d\/(.+?)\.bin/.exec(s); return reseau(f ? `univers-3d/${f[1]}${EXT}` : u, o); };
export type JeuCopie = { code: string; nom: string; regle: string; /** Ce qui change d'une partie à l'autre : semaine, variante. */ tour?: (n: number) => { semaine?: number; variante?: string } };
/** Images par seconde, comptées sur l'appareil : la seule mesure qui vaille pour un téléphone. */
function Fluidite() {
  const [t, setT] = useState("…");
  useEffect(() => { let id = 0, l: number[] = [], avant = performance.now(); const f = (n: number) => { l.push(n - avant); avant = n; if (l.length >= 120) { const s = [...l].sort((a, b) => a - b), c = document.querySelector<HTMLCanvasElement>(".scene canvas"); setT(`${Math.round(1000 / s[60]!)} images/s, les plus lentes ${Math.round(1000 / s[114]!)}${c ? `, ${c.width}×${c.height}, ${c.dataset.niveau ?? ""}` : ""}`); l = []; } id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, []);
  return <p className="pointer-events-none fixed top-[5.4rem] left-3 z-50 bg-[#120b16]/80 px-2 py-0.5 text-xs text-[#fff8e8] tabular-nums">{t}</p>;
}
type Props = { univers: Univers; jeux: JeuCopie[]; /** La vraie page de partie de l'univers. */ partie: (v: MatchView) => ReactNode; /** Le seuil aux couleurs de l'univers. */ seuil: (x: { jeux: JeuCopie[]; entre: (code: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) => ReactNode };
function Copie({ jeux, partie, seuil }: Props) {
  const q = new URLSearchParams(location.search), [jeu, setJeu] = useState<JeuCopie | null>(jeux.find((x) => x.code === q.get("mode")) ?? null), [n, setN] = useState(0), [v, setV] = useState<MatchView | null>(null), [mesure, setMesure] = useState(false);
  relance.f = () => { window.scrollTo(0, 0); setV(null); if (q.get("mode")) setN((x) => x + 1); else { setJeu(null); setN((x) => x + 1); } };
  useEffect(() => { if (jeu) setV(ouvre(jeu.code, jeu.nom, { graine: Number(q.get("graine") ?? 0) || Math.floor(Math.random() * 1e6) + 1, semaine: Number(q.get("semaine") ?? jeu.tour?.(n).semaine ?? 0), variante: q.get("variante") ?? jeu.tour?.(n).variante, essai: (e) => { for (const k of ["hp", "round"]) if (q.has(k)) (e as Record<string, number>)[k] = Number(q.get(k)); } })); }, [jeu, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{v && jeu ? <div key={v.id}>{partie(v)}</div> : seuil({ jeux, entre: (c) => setJeu(jeux.find((x) => x.code === c)!), mesure, setMesure })}{mesure && v ? <Fluidite /> : null}</>;
}
/** `habille` : les fournisseurs propres à l'univers (sons, thème). */
export function monteCopie(p: Props, habille: (x: ReactNode) => ReactNode) { void reseau("questions.json").then((r) => r.json()).then((j) => { charge(j, p.univers); createRoot(document.getElementById("racine")!).render(<LocaleProvider locale="fr">{habille(<Copie {...p} />)}</LocaleProvider>); }); }
