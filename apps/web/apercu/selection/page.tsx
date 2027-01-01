import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/selection/selection.css";
import { MODES_3D } from "../../../../packages/game/src/selection-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { double } from "../../../../packages/pedagogy/src/univers/selection/double";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/selection/ambiance";
import { LIME, Mots } from "../../src/components/univers/selection/art";
import { Play } from "../../src/components/univers/selection/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = { "double-elimination": double } as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "selection")!;
const tours: Record<string, JeuCopie["tour"]> = { "double-elimination": (n) => ({ variante: n % 3 === 2 ? "contre" : "classique" }) };
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code) && moteurs[m.code]).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: tours[m.code] }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="gradins min-h-dvh px-5 py-10"><div className="mx-auto max-w-md"><h1 className="text-[2.6rem]"><Mots colors={LIME}>La Sélection</Mots></h1><p className="mt-4 text-lg leading-snug">Choisis un jeu. Réponds juste, et ton geste part. Un raté ne lance rien.</p>
    <ul className="piste mt-7">{l.map((j, i) => <li key={j.code}><button type="button" className="grid min-h-24 w-full grid-cols-[2.6rem_1fr] items-center gap-3 px-6 py-3 text-left" onClick={() => go(j.code)}><span className="large text-3xl text-craie-jaune">{i + 1}</span><span><span className="large block text-xl">{j.nom}</span><span className="mt-0.5 block text-sm leading-snug">{j.regle}</span></span></button></li>)}</ul>
    <label className="mt-7 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="mt-3 text-sm opacity-70">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "selection", moteurs }, jeux, partie: (v) => <div className="cratere"><Play initial={v} back="/" /></div>, seuil: (x) => <div className="cratere"><Seuil {...x} /></div> }, (x) => <AmbianceProvider>{x}</AmbianceProvider>);
