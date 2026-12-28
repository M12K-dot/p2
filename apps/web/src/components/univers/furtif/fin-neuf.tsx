"use client";
import type { ConseilView, TraitreView, TraqueView } from "@p2/pedagogy/client";
import { useU } from "@/i18n/univers-client";
import type { MatchView } from "@/server/univers/service";
import { Agent, Art, PIECE } from "./art";
import { Notebook } from "./choix-neuf";

/** Ce que la fin révèle dans les modes où quelque chose était caché. */
export function AfterNeuf({ v }: { v: MatchView }) {
  const t = useU().f, n = t.neuf, e = n.end, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  if (v.mode === "eleve-traitre") {
    const w = v.world as TraitreView, who = w.agents.flatMap((a, i) => (a.traitor ? [i] : [])), mine = v.me === null ? null : w.agents[v.me];
    return <div className="mt-9"><h2 className="text-3xl">{(who.length > 1 ? e.traitors : e.traitor)(who.map((i) => v.seats[i]!.short).join(", "))}</h2><ul className="mt-3 flex gap-4">{who.map((i) => <li key={i} className="w-28 text-center font-bold"><Agent look={v.seats[i]!.look} />{v.seats[i]!.name}{w.agents[i]!.caught ? <span className="block text-sm font-normal">{e.caught}</span> : null}</li>)}</ul>{mine?.traitor && mine.caught && v.end?.mine ? <p className="mt-2">{e.redeemed}</p> : null}<Notebook v={v} open={false} /></div>;
  }
  if (v.mode === "la-traque") {
    const w = v.world as TraqueView; if (!w.path) return null;
    return <div className="mt-9"><h2 className="text-3xl">{e.route}</h2><ol className="mt-3 flex flex-wrap gap-2">{w.path.slice(-10).map((p, i, l) => <li key={i} className="flex items-center gap-2 font-bold"><span className={i === l.length - 1 ? "bg-[var(--rouge)] px-2 py-1 text-[#fff8e8]" : "bg-white px-2 py-1"}>{cap(n.place[p]!)}</span></li>)}</ol></div>;
  }
  if (v.mode === "conseil-des-elites" && v.me !== null) {
    const w = v.world as ConseilView, at = w.climbs[v.me]!.at;
    return <ul className="mt-9 grid gap-2 sm:grid-cols-2">{w.champions.map((c, k) => <li key={c.code} className="flex items-center gap-3 border-b-2 border-encre py-1"><Art svg={k < at ? PIECE["conseil-des-elites"]! : ""} className="w-9 shrink-0" /><span className={k < at ? "font-bold" : "text-encre-2"}>{n.champion[c.code]![0]}</span></li>)}</ul>;
  }
  return null;
}
