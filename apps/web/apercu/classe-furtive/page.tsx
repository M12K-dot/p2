import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/furtif/furtif.css";
import { MODES_3D } from "../../../../packages/game/src/furtive-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import { camps } from "../../../../packages/pedagogy/src/univers/camps";
import { cible } from "../../../../packages/pedagogy/src/univers/cible";
import { classes } from "../../../../packages/pedagogy/src/univers/classes";
import { defenses } from "../../../../packages/pedagogy/src/univers/defenses";
import { infiltration } from "../../../../packages/pedagogy/src/univers/infiltration";
import { mission } from "../../../../packages/pedagogy/src/univers/mission";
import { professeur } from "../../../../packages/pedagogy/src/univers/furtif/professeur";
import { examen } from "../../../../packages/pedagogy/src/univers/furtif/examen";
import { ile } from "../../../../packages/pedagogy/src/univers/furtif/ile";
import { bataille } from "../../../../packages/pedagogy/src/univers/furtif/bataille";
import { vol } from "../../../../packages/pedagogy/src/univers/furtif/vol";
import { conseil } from "../../../../packages/pedagogy/src/univers/furtif/conseil";
import { survivant } from "../../../../packages/pedagogy/src/univers/furtif/survivant";
import { traitre } from "../../../../packages/pedagogy/src/univers/furtif/traitre";
import { traque } from "../../../../packages/pedagogy/src/univers/furtif/traque";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/furtif/ambiance";
import { Play } from "../../src/components/univers/furtif/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = { "la-cible": cible, "les-defenses": defenses, "classe-contre-classe": classes, "les-deux-camps": camps, "la-mission-secrete": mission, infiltration, "la-traque": traque, "protection-du-professeur": professeur, "operation-ile": ile, "examen-impossible": examen, "eleve-traitre": traitre, "dernier-survivant": survivant, "conseil-des-elites": conseil, "vol-des-notes": vol, "bataille-generale": bataille } as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "classe-furtive")!;
const tours: Record<string, JeuCopie["tour"]> = { "bataille-generale": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "brouillard" : "plan" }), "vol-des-notes": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "carnets" : "casiers" }), "conseil-des-elites": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "muet" : "table" }), "dernier-survivant": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "fil" : "passerelle" }), "eleve-traitre": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "duo" : "solitaire" }), "examen-impossible": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "surprise" : "sujet" }), "operation-ile": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "tempete" : "calme" }), "protection-du-professeur": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "obscur" : "annonce" }), "la-traque": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "brume" : "quartier" }), infiltration: (n) => ({ semaine: n % 4, variante: ["rdc", "etage", "toit"][n % 3]! }), "les-defenses": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "voile" : "classique" }), "la-cible": (n) => ({ semaine: n % 4, variante: n % 5 === 4 ? "nuit" : "classique" }) };
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code) && moteurs[m.code]).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: tours[m.code] }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="nuit grid min-h-dvh place-items-center bg-[#120b16] px-5 py-8 text-[#fff8e8]"><div className="w-full max-w-md"><h1 className="text-6xl leading-none">La Classe Furtive</h1><p className="mt-3 text-lg leading-snug">Choisis un jeu. Réponds juste, et ton action part. Un raté ne lance rien.</p>
    <ul className="mt-6 space-y-3">{l.map((j, i) => <li key={j.code}><button type="button" className={`ticket w-full !justify-start !py-3 !text-left ${["", "jade", "encre"][i % 3]}`} onClick={() => go(j.code)}><span><span className="block text-2xl leading-none">{j.nom}</span><span className="mt-1 block font-sans text-sm leading-snug font-normal normal-case">{j.regle}</span></span></button></li>)}</ul>
    <label className="mt-6 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="mt-3 text-sm opacity-70">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "classe-furtive", moteurs }, jeux, partie: (v) => <div className="furtif"><Play initial={v} back="/" /></div>, seuil: (x) => <div className="furtif"><Seuil {...x} /></div> }, (x) => <AmbianceProvider>{x}</AmbianceProvider>);
