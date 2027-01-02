import { useState } from "react";
import "../../src/app/globals.css";
import "../../src/components/univers/trois-epreuves/epreuves.css";
import { MODES_3D } from "../../../../packages/game/src/epreuves-3d/types";
import { UNIVERSES } from "../../../../packages/pedagogy/src/univers/catalogue";
import type { Engine } from "../../../../packages/pedagogy/src/univers/moteur";
import { ecrit } from "../../../../packages/pedagogy/src/univers/trois-epreuves/ecrit";
import { eliminatoires } from "../../../../packages/pedagogy/src/univers/trois-epreuves/eliminatoires";
import { foret } from "../../../../packages/pedagogy/src/univers/trois-epreuves/foret";
import { guet } from "../../../../packages/pedagogy/src/univers/trois-epreuves/guet";
import { livraison } from "../../../../packages/pedagogy/src/univers/trois-epreuves/livraison";
import { parchemins } from "../../../../packages/pedagogy/src/univers/trois-epreuves/parchemins";
import { pieges } from "../../../../packages/pedagogy/src/univers/trois-epreuves/pieges";
import { promotion } from "../../../../packages/pedagogy/src/univers/trois-epreuves/promotion";
import { relais } from "../../../../packages/pedagogy/src/univers/trois-epreuves/relais";
import { strategie } from "../../../../packages/pedagogy/src/univers/trois-epreuves/strategie";
import { tournoi } from "../../../../packages/pedagogy/src/univers/trois-epreuves/tournoi";
import { voile } from "../../../../packages/pedagogy/src/univers/trois-epreuves/voile";
import { AmbianceProvider, useAmbiance } from "../../src/components/univers/trois-epreuves/ambiance";
import { LocaleProvider } from "../../src/i18n/client";
import { Play } from "../../src/components/univers/trois-epreuves/play";
import { monteCopie, type JeuCopie } from "../outils/seuil";

const moteurs = { "examen-ecrit": ecrit, "foret-de-la-mort": foret, "parchemins-sacres": parchemins, eliminatoires, "tournoi-final": tournoi, "equipes-de-trois": relais, "champ-des-pieges": pieges, "mission-d-infiltration": guet, "test-de-strategie": strategie, "mission-de-livraison": livraison, "voile-d-illusion": voile, "la-grande-promotion": promotion } as unknown as Record<string, Engine>, carte = UNIVERSES.find((u) => u.code === "trois-epreuves")!;
const jeux = carte.modes.filter((m) => (MODES_3D as readonly string[]).includes(m.code) && moteurs[m.code]).map((m): JeuCopie => ({ code: m.code, nom: m.name, regle: m.rule, tour: (n) => ({ variante: moteurs[m.code]!.variants[n % 3 === 2 ? 1 : 0] }) }));
function Seuil({ jeux: l, entre, mesure, setMesure }: { jeux: JeuCopie[]; entre: (c: string) => void; mesure: boolean; setMesure: (b: boolean) => void }) {
  const a = useAmbiance(), [son, setSon] = useState(true), go = (c: string) => { a.set({ effects: son, music: false }); entre(c); };
  return <main className="grid min-h-dvh place-items-center bg-[var(--celadon)] px-7 py-8"><div className="rouleau w-full max-w-md"><h1 className="text-5xl">Les Trois Épreuves</h1><p className="mt-3 leading-snug">Choisis une étape. Réponds juste, et ton geste part. Un raté ne lance rien.</p>
    <ul className="mt-5 space-y-3">{l.map((j) => <li key={j.code}><button type="button" className="galet w-full !justify-start !py-3 !text-left" onClick={() => go(j.code)}><span><span className="block text-2xl leading-none">{j.nom}</span><span className="mt-1 block font-sans text-sm leading-snug">{j.regle}</span></span></button></li>)}</ul>
    <label className="mt-5 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={son} onChange={(e) => setSon(e.target.checked)} />Avec le son</label><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5" checked={mesure} onChange={(e) => setMesure(e.target.checked)} />Montrer les images par seconde</label><p className="mt-2 text-sm">Copie d'essai. Élèves inventés, rien n'est enregistré.</p></div></main>;
}
monteCopie({ univers: { code: "trois-epreuves", moteurs }, jeux, partie: (v) => <div className="epreuves"><Play initial={v} back="/" /></div>, seuil: (x) => <div className="epreuves"><Seuil {...x} /></div> }, (x) => <LocaleProvider locale={new URLSearchParams(location.search).get("lang") === "en" ? "en" : "fr"}><AmbianceProvider>{x}</AmbianceProvider></LocaleProvider>);
