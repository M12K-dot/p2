"use client";
import { useState } from "react";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import type { CampagneVue, Rang } from "@/server/univers/barrieres/vue";
import { Eleve } from "../art";
import { campDe } from "./carte";
import { personne } from "./modele";

const Gens = ({ v, l }: { v: CampagneVue; l: Rang[] }) => <ol className="space-y-1.5">{l.map((r) => { const g = personne(v, r.id); return g ? <li key={r.id} className={cn("flex items-center gap-3 rounded-full py-1 pr-5 pl-1.5", g.moi ? "bg-[var(--citron)] font-semibold text-[#10231c]" : "bg-[rgb(23_80_78/0.45)]")}><span className="block size-11 shrink-0 overflow-hidden rounded-full bg-[var(--sarcelle)] px-1 pt-1"><Eleve look={g.look} /></span><span className="ample w-7 text-center text-lg">{r.rang}</span><span className="min-w-0 flex-1 truncate">{g.nom}</span><span className="tabular-nums">{r.points ?? "?"}</span></li> : null; })}</ol>;
/** Classements : la colonie, le général, les alliances, puis classes et établissements quand il y en a. */
export function Rangs({ v }: { v: CampagneVue }) {
  const t = useA(), c = t.loi.campagne, r = c.rangs, k = v.classements, tabs = [["general", r.general, k.general.length], ["colonie", r.colonie, k.colonie.length], ["alliances", r.alliances, k.alliances.length], ["classes", r.classes, k.classes.length], ["ecoles", r.ecoles, k.ecoles.length]].filter((x) => x[2]) as [string, string, number][], [tab, setTab] = useState("general"), on = tabs.some((x) => x[0] === tab) ? tab : tabs[0]?.[0], groupes = on === "classes" ? k.classes : on === "ecoles" ? k.ecoles : null;
  if (!on) return <p className="doux">{r.vide}</p>;
  return (
    <>
      <div className="flex flex-wrap gap-2">{tabs.map(([x, y]) => <button key={x} type="button" className="grain" aria-pressed={on === x} onClick={() => setTab(x)}>{y}</button>)}</div>
      {on === "general" ? <><Gens v={v} l={k.general} />{k.general.some((x) => x.points === null) ? <p className="doux text-sm leading-snug">{r.caches}</p> : null}</> : on === "colonie" ? <Gens v={v} l={k.colonie} /> : null}
      {on === "alliances" ? <><ol className="space-y-1.5">{k.alliances.map((x) => { const a = v.alliances.find((y) => y.id === x.id); return <li key={x.id} className={cn("flex items-center gap-3 rounded-full py-2.5 pr-5 pl-4", a?.mienne ? "bg-[var(--citron)] font-semibold text-[#10231c]" : "bg-[rgb(23_80_78/0.45)]")}><i aria-hidden className="size-3.5 rounded-full" style={{ background: campDe(v, x.id) }} /><span className="ample w-7 text-center text-lg">{x.rang}</span><span className="min-w-0 flex-1 leading-tight">{c.accords.nom(a?.graine ?? 0)}<span className="block text-sm opacity-75">{c.accords.membres(x.membres)}</span></span><span className="tabular-nums">{x.points}</span></li>; })}</ol><p className="doux text-sm leading-snug">{r.moyenne}</p></> : null}
      {groupes ? <><ol className="space-y-1.5">{groupes.map((x) => <li key={x.nom} className={cn("flex items-center gap-3 rounded-full py-2.5 pr-5 pl-4", x.mienne ? "bg-[var(--citron)] font-semibold text-[#10231c]" : "bg-[rgb(23_80_78/0.45)]")}><span className="ample w-7 text-center text-lg">{x.rang}</span><span className="min-w-0 flex-1 leading-tight">{x.nom}<span className="block text-sm opacity-75">{c.liste.joueurs(x.membres)}</span></span><span className="tabular-nums">{x.points}</span></li>)}</ol><p className="doux text-sm leading-snug">{r.moyenne}</p></> : null}
    </>
  );
}
