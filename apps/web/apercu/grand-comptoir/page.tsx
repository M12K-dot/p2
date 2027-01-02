import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/grand-comptoir/comptoir.css";
import { MODES_3D } from "../../../../packages/game/src/comptoir-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import { COMPTOIR_ENGINES } from "../../../../packages/pedagogy/src/univers/grand-comptoir";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/grand-comptoir/ambiance";
import { Titre } from "../../src/components/univers/grand-comptoir/art";
import { Play } from "../../src/components/univers/grand-comptoir/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = Object.fromEntries(Object.entries(COMPTOIR_ENGINES).map(([k, m]) => [k.split("/")[1]!, m])) as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "grand-comptoir")!;
const SECONDE: Record<string, string> = { "la-vente-aux-encheres": "sans-cachet", "l-investissement-risque": "brume", "le-marche-fluctuant": "caravanes", "la-dette": "vent", "le-capital-initial": "vogue", "la-banque": "un-seul-taux", "le-jeu-des-allumettes": "trois-rangees", "le-marche-noir": "faussaires", "la-course-au-million": "paliers", "la-double-ou-rien": "triple", "le-contrat-dangereux": "petites-lignes", "la-crise-economique": "tempete", "le-dernier-solvable": "sans-envoi", "le-grand-jeu-financier": "krach" }, tours: Record<string, JeuCopie["tour"]> = Object.fromEntries(Object.entries(SECONDE).map(([k, x]) => [k, (n: number) => ({ variante: n % 3 === 2 ? x : k === "le-jeu-des-allumettes" ? "une-rangee" : "classique" })]));
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code)).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: tours[m.code] }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="grid min-h-dvh place-items-center px-5 py-8"><div className="w-full max-w-md"><h1 className="text-5xl"><Titre>Le Grand Comptoir</Titre></h1><p className="mt-4 text-lg leading-snug">Choisis un jeu. Réponds juste, et ton action part. Un raté ne lance rien.</p>
    <ul className="mt-6 space-y-4">{l.map((j) => <li key={j.code}><button type="button" className="tampon creux w-full !justify-start !px-5 !py-4 !text-left" onClick={() => go(j.code)}><span><span className="block text-2xl">{j.nom}</span><span className="mt-1 block font-sans text-sm leading-snug font-normal">{j.regle}</span></span></button></li>)}</ul>
    <label className="mt-6 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="mt-3 text-sm">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "grand-comptoir", moteurs }, jeux, partie: (v) => <div className="comptoir"><Play initial={v} retour="/" /></div>, seuil: (x) => <div className="comptoir"><Seuil {...x} /></div> }, (x) => <AmbianceProvider>{x}</AmbianceProvider>);
