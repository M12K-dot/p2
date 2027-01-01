"use client";
import { useState } from "react";
import { useC } from "@/i18n/cites-client";
import { Art } from "./dessin";

export type FicheIle = { titre: string; lignes: string[]; jouer: boolean; /** Où elle est sur la carte, en pour cent. */ ou: { left: number; top: number; width: number; height: number } };
/** La carte du monde. Chaque île se touche ; son histoire se lit dessous, et la liste complète reste à portée de clavier. */
export function Carte({ svg, iles, forme }: { svg: string; iles: FicheIle[]; /** Largeur sur hauteur. */ forme: string }) {
  const p = useC(), [i, setI] = useState<number | null>(null), x = i === null ? null : iles[i]!;
  return (
    <div>
      <div className="bloc overflow-hidden" style={{ aspectRatio: forme }}><Art svg={svg} className="absolute inset-0 [&>svg]:h-full" />
        {iles.map((f, k) => <button key={k} type="button" className="ile-zone" aria-pressed={i === k} aria-label={`${f.titre}. ${f.lignes.join(". ")}`} style={{ left: `${f.ou.left}%`, top: `${f.ou.top}%`, width: `${f.ou.width}%`, height: `${f.ou.height}%` }} onClick={() => setI(k)} />)}
      </div>
      <div className="bloc clair mt-4 min-h-24 px-4 py-3" aria-live="polite">{x ? <><p className="titre text-xl">{x.titre}</p><ul className="mt-1 leading-snug">{x.lignes.map((l) => <li key={l}>{l}</li>)}</ul>{x.jouer ? <a href="/univers/cites-libres/la-conquete-des-territoires" className="lien">{p.monde.jouer}</a> : null}</> : <p className="leading-snug">{p.monde.touche[0]!.toUpperCase() + p.monde.touche.slice(1)}.</p>}</div>
      <details className="mt-2"><summary className="lien cursor-pointer">{p.monde.iles}</summary><ul className="grid gap-x-8 gap-y-1.5 text-sm leading-snug sm:grid-cols-2">{iles.map((f) => <li key={f.titre}><b>{f.titre}</b>{p.colon}{f.lignes.join(", ")}</li>)}</ul></details>
    </div>
  );
}
