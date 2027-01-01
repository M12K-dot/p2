"use client";
import type { ElitesView, TraitreView, TraqueView } from "@p2/pedagogy/client";
import { useU } from "@/i18n/univers-client";
import type { MatchView } from "@/server/univers/service";
import { Agent, Art, PIECE } from "./art";
import { Notebook } from "./choix-neuf";
import { nameOf } from "./recit-neuf";
import type { universFr } from "@/i18n/univers";

type T = (typeof universFr)["f"];
/** Ce qui a trahi ou protégé un traître : ses sabotages, le monde autour de lui, et les votes contre lui. */
export function trail(v: MatchView, t: T, who: number): string[] {
  const n = t.neuf, e = n.end, w = v.world as TraitreView, acts = w.acts.filter((a) => a.seat === who);
  return [
    ...(acts.length ? acts.map((a) => e.sabbed(a.round, n.shop[a.at]!, (w.pages.find((p) => p.round === a.round)?.shops[a.at]!.who.length ?? 1) - 1)) : [e.noSab]),
    ...w.ballots.flatMap((b) => { const by = b.on.flatMap((on, i) => (on === who ? [nameOf(v, t, i)] : [])); return by.length ? [e.against(b.round, by.join(", "))] : []; }),
    ...(w.ballots.some((b) => b.on.includes(who)) ? [] : [e.nobody]),
  ];
}
/** Le titre et la raison vus par un traître : « Mission accomplie » ne lui dirait pas de quel côté il a gagné. */
export function hiddenEnd(v: MatchView, t: T): { title: string; why: string } | null {
  if (v.mode !== "eleve-traitre" || v.me === null || !v.end) return null;
  const me = (v.world as TraitreView).agents[v.me]!, built = v.end.reason === "planeur-envole"; if (!me.traitor) return null;
  const [title, why] = t.neuf.end.hid[me.caught ? (v.end.mine ? "redeemed" : built ? "late" : "caught") : v.end.mine ? "win" : built ? "lose" : "idle"]!; return { title, why };
}

/** Ce que la fin révèle dans les modes où quelque chose était caché. */
export function AfterNeuf({ v }: { v: MatchView }) {
  const t = useU().f, n = t.neuf, e = n.end, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  if (v.mode === "eleve-traitre") {
    const w = v.world as TraitreView, who = w.agents.flatMap((a, i) => (a.traitor ? [i] : [])), mine = v.me === null ? null : w.agents[v.me], alone = who.length === 1 && who[0] === v.me;
    return <div className="mt-9"><h2 className="text-3xl">{alone ? e.traitorYou(v.seats[v.me!]!.short) : (who.length > 1 ? e.traitors : e.traitor)(who.map((i) => nameOf(v, t, i)).join(", "))}</h2>
      <ul className="mt-3 grid gap-5">{who.map((i) => <li key={i} className="flex items-start gap-4"><div className="w-24 shrink-0 text-center font-bold sm:w-28"><Agent look={v.seats[i]!.look} />{w.agents[i]!.caught ? <span className="block text-sm font-normal">{e.caught}</span> : null}</div><ul className="min-w-0 flex-1 space-y-1.5">{trail(v, t, i).map((x, k) => <li key={k} className="border-l-4 border-[var(--rouge)] pl-2.5 leading-snug">{x}</li>)}</ul></li>)}</ul>
      {mine?.traitor && mine.caught && v.end?.mine ? <p className="mt-2">{e.redeemed}</p> : null}<Notebook v={v} open={false} /></div>;
  }
  if (v.mode === "la-traque") {
    const w = v.world as TraqueView; if (!w.path) return null;
    return <div className="mt-9"><h2 className="text-3xl">{e.route}</h2><ol className="mt-3 flex flex-wrap gap-2">{w.path.slice(-10).map((p, i, l) => <li key={i} className="flex items-center gap-2 font-bold"><span className={i === l.length - 1 ? "bg-[var(--rouge)] px-2 py-1 text-[#fff8e8]" : "bg-white px-2 py-1"}>{cap(n.place[p]!)}</span></li>)}</ol></div>;
  }
  if (v.mode === "conseil-des-elites" && v.me !== null) {
    const w = v.world as ElitesView, at = w.climbs[v.me]!.at;
    return <ul className="mt-9 grid gap-2 sm:grid-cols-2">{w.champions.map((c, k) => <li key={c.code} className="flex items-center gap-3 border-b-2 border-encre py-1"><Art svg={k < at ? PIECE["conseil-des-elites"]! : ""} className="w-9 shrink-0" /><span className={k < at ? "font-bold" : "text-encre-2"}>{n.champion[c.code]![0]}</span></li>)}</ul>;
  }
  return null;
}
