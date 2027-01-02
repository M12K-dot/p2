import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/royaume-des-regles/regles.css";
import { FAITS } from "../../../../packages/game/banc3d/faits";
import { MODES_3D } from "../../../../packages/game/src/royaume-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import { inconnu } from "../../../../packages/pedagogy/src/univers/royaume-des-regles/inconnu";
import { verite } from "../../../../packages/pedagogy/src/univers/royaume-des-regles/verite";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/royaume-des-regles/ambiance";
import { Art, cover, VIEW } from "../../src/components/univers/royaume-des-regles/art";
import { Play } from "../../src/components/univers/royaume-des-regles/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = { "le-jeu-inconnu": inconnu, "la-double-verite": verite } as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "royaume-des-regles")!;
const tours: Record<string, JeuCopie["tour"]> = { "le-jeu-inconnu": (n) => ({ semaine: n % 4, variante: n % 4 === 3 ? "brume" : "classique" }), "la-double-verite": (n) => ({ semaine: n % 4, variante: n % 3 === 2 ? "murmures" : "classique" }) };
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code) && moteurs[m.code]).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: tours[m.code] }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="grid min-h-dvh place-items-center px-5 py-8"><div className="w-full max-w-md"><h1 className="text-[clamp(2.7rem,13vw,4rem)]"><span className="r-enseigne">Le Royaume des Règles</span></h1><p className="mt-5 text-lg leading-snug font-bold">Choisis un jeu. Réponds juste, et ta pièce tient. Un raté ne change rien sur le plateau.</p>
    <ul className="mt-5 space-y-4">{l.map((j) => <li key={j.code}><button type="button" className="r-bois r-case w-full text-left" onClick={() => go(j.code)}><Art svg={cover(VIEW[j.code] ?? "")} className="r-vue h-36 w-full [&>svg]:h-full" /><span className="r-titre mt-2 block px-1 text-2xl">{j.nom}</span><span className="block px-1 leading-snug">{j.regle}</span></button></li>)}</ul>
    <label className="mt-7 flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="mt-3 text-sm">Copie d&apos;essai. Élèves inventés, rien n&apos;est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "royaume-des-regles", moteurs, faits: FAITS }, jeux, partie: (v) => <div className="regles"><Play initial={v} back="/" /></div>, seuil: (x) => <div className="regles"><Seuil {...x} /></div> }, (x) => <AmbianceProvider>{x}</AmbianceProvider>);
