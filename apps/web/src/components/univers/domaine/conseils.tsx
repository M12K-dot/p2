"use client";
import type { domaine } from "@p2/pedagogy/client";
import { useD } from "@/i18n/domaine-client";
import { taupeTexte } from "@/i18n/domaine-taupe";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Signal } from "./art";
import { cap } from "./mots";

/** La Taupe, une fois finie : qui a voté contre qui à chaque conseil, et ce que chacun pouvait savoir à ce moment-là. */
export function Conseils({ v }: { v: MatchView }) {
  const d = useD(), t = taupeTexte(d.lang), w = v.world as domaine.TaupeView; if (v.mode !== "la-taupe" || !w.councils?.length) return null;
  const name = (i: number) => (i === v.me ? t.you : v.seats[i]?.short ?? ""), list = (xs: string[]) => cap(xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + t.and + xs.at(-1)), got = w.councils.flatMap((c) => c.votes).filter((x) => x.on !== null && x.on === v.me).length;
  return (
    <>
      <h2 className="mt-11 text-3xl">{t.title}</h2>
      {v.me === null ? null : <p className="mt-2 text-lg font-bold">{got ? t.votes(got, w.councils.length) : t.noVote}</p>}
      <ol className="mt-3 space-y-3">
        {w.councils.map((c) => {
          const aimed = [...new Set(c.votes.flatMap((x) => (x.on === null ? [] : [x.on])))].sort((a, b) => Number(b === v.me) - Number(a === v.me) || c.votes.filter((x) => x.on === b).length - c.votes.filter((x) => x.on === a).length), blank = c.votes.filter((x) => x.on === null).map((x) => name(x.by)), on = c.out;
          return (
            <li key={c.round} className="rounded-lg bg-[#fffdf8] px-4 py-3">
              <p className="d-titre text-2xl">{t.after(c.round)}</p>
              <p className="mt-0.5 font-bold">{on === null ? t.split : (c.mole ? t.mole : t.innocent)(on === v.me, name(on))}</p>
              <ul className="mt-2 space-y-1.5">
                {aimed.map((j) => { const by = c.votes.filter((x) => x.on === j), me = j === v.me; return <li key={j} className={cn("flex gap-3 leading-snug", me && "-mx-2 rounded bg-[#ffe5ae] px-2 py-1")}><Signal k="oeil" className="w-6 shrink-0" /><span><b>{t.against(name(j), me, list(by.map((x) => name(x.by))))}</b>. {[t.seen(me, by[0]!.seen, c.leaks), ...by.filter((x) => x.saw).map((x) => t.saw(name(x.by), x.by === v.me))].join(" ")}</span></li>; })}
                {blank.length ? <li className="pl-9 text-sm">{t.blank(list(blank))}.</li> : null}
              </ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}
