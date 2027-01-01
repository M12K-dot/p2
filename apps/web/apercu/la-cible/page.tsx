import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../src/app/globals.css";
import "../../src/components/univers/furtif/furtif.css";
import { LocaleProvider } from "../../src/i18n/client";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/furtif/ambiance";
import { Play } from "../../src/components/univers/furtif/play";
import { relance } from "./liens";
import { charge, ouvre, vue } from "./serveur";

// la page interroge le site pendant qu'un élève à terre attend : la copie lui répond de mémoire
const reseau = window.fetch.bind(window);
window.fetch = async (u, o) => { const s = String(u instanceof Request ? u.url : u); if (s.includes("/api/parties/")) { const v = Number(/v=(\d+)/.exec(s)?.[1] ?? -1), x = vue(); return x.version === v ? new Response(null, { status: 204 }) : Response.json(x); } const f = /univers-3d\/(.+?)\.bin/.exec(s); return reseau(f ? `univers-3d/${f[1]}${EXT}` : u, o); };
declare const EXT: string;

function Seuil({ onEntre }: { onEntre: () => void }) {
  const a = useAmbiance(), go = (son: boolean) => { a.set({ effects: son, music: false }); onEntre(); };
  return <main className="nuit grid min-h-dvh place-items-center bg-[#120b16] px-6 text-[#fff8e8]"><div className="max-w-sm text-center"><h1 className="text-7xl">La Cible</h1><p className="mt-4 text-lg leading-snug">Vise un point de l'automate, réponds à la question, et ton tir part. Un raté ne lance rien.</p><div className="mt-8 flex flex-col gap-4"><button type="button" className="ticket !min-h-16 !text-2xl" onClick={() => go(true)}>Jouer avec le son</button><button type="button" className="ticket jade" onClick={() => go(false)}>Jouer sans le son</button></div><p className="mt-8 text-sm opacity-70">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
function Copie() {
  const [n, setN] = useState(-1), q = new URLSearchParams(location.search), k0 = Number(q.get("automate") ?? 0);
  relance.f = () => { window.scrollTo(0, 0); setN((x) => x + 1); };
  const [v, setV] = useState<ReturnType<typeof ouvre> | null>(null);
  useEffect(() => { if (n >= 0) setV(ouvre((k0 + n) % 4, Number(q.get("graine") ?? 0) || Math.floor(Math.random() * 1e6) + 1, n % 5 === 4 ? "nuit" : "classique")); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="furtif">{v && n >= 0 ? <Play key={v.id} initial={v} back="/" /> : <Seuil onEntre={() => setN(0)} />}</div>;
}
const racine = document.getElementById("racine")!;
void reseau("questions.json").then((r) => r.json()).then((j) => { charge(j); createRoot(racine).render(<LocaleProvider locale="fr"><AmbianceProvider><Copie /></AmbianceProvider></LocaleProvider>); });
