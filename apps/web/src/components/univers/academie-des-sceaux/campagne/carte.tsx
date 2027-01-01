"use client";
import { sceaux } from "@p2/pedagogy/client";
import { PEAU, domeSvg, drapeau, eclat } from "@p2/game/src/academie-des-sceaux/colonies";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import type { CampagneVue } from "@/server/univers/barrieres/vue";
import { Art, LUMIERE, T } from "../art";

const CAMP = ["#59d2e0", "#ff8a4a", "#8fd35a", "#c9b8ff", "#ff9ad0", "#ffe27a"] as const;
export const campDe = (v: CampagneVue, id: string | null | undefined): string => { const k = v.alliances.findIndex((a) => a.id === id); return k < 0 ? T.brume : CAMP[k % CAMP.length]!; };
/** Où se pose chaque colonie, en pour cent : un anneau, puisque chacune touche ses deux voisines. */
const POSE = (n: number) => Array.from({ length: n }, (_, i) => { const a = (-90 + (i * 360) / n) * (Math.PI / 180); return [50 + Math.cos(a) * (n > 7 ? 41 : 36), 50 + Math.sin(a) * (n > 4 ? 37 : 34)] as const; });
/** La ville vue de haut : les colonies, les rues, qui tient quoi et où ça bouge. On touche une colonie pour la choisir. */
export function Carte({ v, sel, pick, className }: { v: CampagneVue; sel: number | null; pick: (i: number) => void; className?: string }) {
  const t = useA(), l = t.loi, c = l.campagne, n = v.zones.length, at = POSE(n), w = n > 7 ? 21 : n > 4 ? 27 : 31, rues = [...v.zones.map((_, i) => [i, (i + 1) % n] as const), ...v.lois.filter((x) => x.code === "passage" && !x.relecture).map((x) => [x.v.a!, x.v.b!] as const)].filter(([a, b], i, all) => a !== b && all.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)) === i);
  return (
    <div className={cn("relative mx-auto aspect-square w-full max-w-[34rem]", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>{rues.map(([a, b]) => { const [x, y] = at[a]!, [p, q] = at[b]!, on = v.moi.zone !== null && (a === v.moi.zone || b === v.moi.zone), m = [(x + p) / 2 + (50 - (x + p) / 2) * -0.12, (y + q) / 2 + (50 - (y + q) / 2) * -0.12], d = `M${x} ${y}Q${m[0]} ${m[1]} ${p} ${q}`; return <g key={`${a}-${b}`} fill="none" strokeLinecap="round"><path d={d} stroke={on ? T.citron : T.brume} strokeWidth={on ? 2.6 : 1.6} opacity={on ? 0.22 : 0.14} /><path d={d} stroke={on ? T.citron : T.brume} strokeWidth="0.5" opacity={on ? 0.9 : 0.45} strokeDasharray={on ? undefined : "1.2 1.6"} /></g>; })}</svg>
      {v.zones.map((z, i) => {
        const [x, y] = at[i]!, ici = v.moi.zone === i, libre = ici || z.passage, nom = l.colonies[z.code]!, etat = [ici ? c.ici.tu : z.fermee ? c.carte.fermee : z.passage ? c.carte.rue : z.seuil > v.moi.points ? c.carte.seuil(z.seuil) : c.carte.loin, c.ici.peuple(z.monde), z.missions ? c.carte.mission(z.missions) : "", z.relique ? c.carte.eclat : ""].filter(Boolean).join(". ");
        return (
          <button key={z.code} type="button" aria-pressed={sel === i} aria-label={`${nom[1]}. ${etat}`} onClick={() => pick(i)} className="absolute text-center transition-transform hover:scale-105" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, transform: "translate(-50%, -50%)" }}>
            <span className={cn("relative block rounded-full transition-shadow", sel === i && "shadow-[0_0_0_3px_var(--citron)]", !libre && "opacity-60 saturate-[0.6]")}>
              <Art svg={domeSvg(z.code, { ferme: z.fermee, ici })} />
              {z.tenue ? <Art svg={drapeau(z.tenue.alliance ? campDe(v, z.tenue.alliance) : T.brume)} className="absolute top-0 -right-[4%] w-[26%]" /> : null}
              {z.relique ? <Art svg={eclat} className="absolute top-[6%] left-0 w-[20%]" /> : null}
              {z.missions ? <span aria-hidden className="absolute right-[2%] bottom-[24%] grid size-5 place-items-center rounded-full bg-[var(--aube)] text-xs font-bold text-[#2b1a08] sm:size-6">{z.missions}</span> : null}
              {v.evenement && (v.evenement.sorte === "maree" || v.evenement.sorte === "offrande") && v.evenement.zone === i ? <span aria-hidden className="absolute -inset-1 rounded-full" style={{ boxShadow: `0 0 0 2px ${LUMIERE[1]}` }} /> : null}
            </span>
            <span className={cn("-mt-1 block text-[0.78rem] leading-tight font-semibold sm:text-base", ici && "text-[var(--citron)]")}>{nom[0]}</span>
            <span aria-hidden className="doux block text-[0.7rem] leading-tight sm:text-sm">{ici ? c.ici.tu : z.fermee ? c.liste.finie && t.loi.ui.closed : !z.passage && z.seuil > v.moi.points ? l.ui.need(z.seuil).replace(/^\S+ \S+ /, "") : c.ici.peuple(z.monde)}</span>
          </button>
        );
      })}
    </div>
  );
}
/** Couleur de la barrière d'une colonie. */
export const teinteDe = (c: sceaux.loi.Colonie) => PEAU[c].barre;
