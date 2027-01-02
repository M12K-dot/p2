import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/academie-des-sceaux/academie.css";
import { MODES_3D } from "../../../../packages/game/src/academie-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import { SCEAUX_ENGINES } from "../../../../packages/pedagogy/src/univers/academie-des-sceaux/index";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/academie-des-sceaux/ambiance";
import { Play } from "../../src/components/univers/academie-des-sceaux/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = Object.fromEntries(Object.entries(SCEAUX_ENGINES).map(([k, m]) => [k.replace("academie-des-sceaux/", ""), m])) as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "academie-des-sceaux")!;
const tours: Record<string, JeuCopie["tour"]> = { exorcisme: (n) => ({ semaine: n % 4, variante: n % 4 === 3 ? "brume" : undefined }) };
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code) && moteurs[m.code]).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: tours[m.code] }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="grid min-h-dvh place-items-center bg-[radial-gradient(70%_38%_at_50%_0%,#1d5a5a,#04090a)] px-5 py-8"><div className="w-full max-w-md"><h1 className="text-5xl">L'Académie des Sceaux</h1><p className="mt-4 text-lg leading-snug">Choisis un jeu. Réponds juste, et ton sceau part. Un raté ne lance rien.</p>
    <ul className="mt-7 space-y-3">{l.map((j) => <li key={j.code}><button type="button" className="voile w-full px-6 py-5 text-left" onClick={() => go(j.code)}><span className="ample block text-2xl">{j.nom}</span><span className="doux mt-1 block text-sm leading-snug">{j.regle}</span></button></li>)}</ul>
    <label className="mt-6 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="doux mt-3 text-sm">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "academie-des-sceaux", moteurs }, jeux, partie: (v) => <div className="sceaux"><Play initial={v} back="/" /></div>, seuil: (x) => <div className="sceaux"><Seuil {...x} /></div> }, (x) => <AmbianceProvider>{x}</AmbianceProvider>);
