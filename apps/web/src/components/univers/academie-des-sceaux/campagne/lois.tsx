"use client";
import { useState } from "react";
import { sceaux } from "@p2/pedagogy/client";
import { useA } from "@/i18n/univers-academie-client";
import { Detail, Grains, Lignes, type Opt } from "../lignes";
import { Bloc } from "./accords";
import type { Campagne } from "./fil";
import { personne } from "./modele";

type V = Record<string, unknown>;
/** Les lois en vigueur, puis l'écritoire : un modèle, ses valeurs, ce qu'il coûte et ce qu'il entraîne. */
export function Lois({ x }: { x: Campagne }) {
  const t = useA(), l = t.loi, u = l.ui, c = l.campagne, effet = (k: string) => c.lois.textes[k] ?? l.lois[k]![1], v = x.v, me = v.moi, ici = me.zone ?? 0, [now, setNow] = useState<{ code: sceaux.loi.Loi; v: V } | null>(null), nom = (i: number) => l.colonies[v.zones[i]!.code]![1], closed = sceaux.loi.AFFRONTEMENTS.filter((k) => !v.ouverts.includes(k));
  const dire = (w: V) => [w.a !== undefined ? nom(w.a as number) : "", w.b !== undefined ? nom(w.b as number) : "", w.n !== undefined ? u.cost(w.n as number) : "", w.epreuve ? l.actes[w.epreuve as string]![0] : "", w.victoire ? l.victoires[w.victoire as string]![0] : ""].filter(Boolean).join(", ");
  const loin = v.zones.findIndex((z, i) => i !== ici && !z.passage), part = (code: sceaux.loi.Loi): V => { const far = loin >= 0 ? loin : (ici + 1) % v.zones.length; return code === "transfert" ? { n: 20 } : code === "passage" ? { a: ici, b: far } : code === "mission" || code === "treve" ? { a: ici } : code === "seuil" ? { a: far, n: 40 } : code === "epreuves" ? { epreuve: closed[0] } : code === "victoire" ? { victoire: "territoires" } : {}; };
  const grains = (label: string, key: string, list: (readonly [unknown, string])[]) => <Grains label={label} set={(d) => setNow({ code: now!.code, v: { ...now!.v, ...(d as V) } })} list={list.map(([y, s]) => ({ key: String(y), label: s, on: now!.v[key] === y, choice: { [key]: y } }))} />, zones = v.zones.map((_, i) => [i, nom(i)] as const);
  return (
    <>
      <Bloc title={u.inForce}>{v.lois.length ? <ul className="space-y-2.5">{v.lois.map((y) => <li key={y.id} className="border-l-2 border-[var(--citron)] pl-3 leading-snug"><b>{l.lois[y.code]![0]}</b>{dire(y.v as V) ? `${t.colon}${dire(y.v as V)}` : ""}<span className="doux block text-sm">{effet(y.code)} {y.relecture ? <span className="text-[var(--aube)]">{c.lois.relecture}.</span> : <>{u.by(y.par === me.id ? u.you : (personne(v, y.par)?.nom ?? ""))}, {y.reste === null ? u.forever : c.lois.jours(y.reste)}.</>}</span></li>)}</ul> : <p className="doux leading-snug">{u.noLaw}</p>}</Bloc>
      <Bloc title={u.write}>
        <p className="doux mb-2 text-sm">{u.budget(me.dispo)}</p>
        <Lignes set={(d) => setNow(d as { code: sceaux.loi.Loi; v: V } | null)} list={sceaux.loi.LOIS.filter((k) => !now || now.code === k).map((k): Opt => ({ key: k, label: l.lois[k]![0], note: k === "epreuves" && !closed.length ? u.openAll   : effet(k), on: now?.code === k, off: me.dispo < me.prix[k] || (k === "epreuves" && !closed.length), tag: String(me.prix[k]), choice: now?.code === k ? null : { code: k, v: part(k) } }))} />
        {now ? <><button type="button" className="lien" onClick={() => setNow(null)}>{u.other}</button><div className="flex flex-col gap-3 rounded-3xl bg-[rgb(6_26_29/0.5)] px-4 py-4">
          <Detail title={l.lois[now.code]![0]} sub={dire(now.v)}>{effet(now.code)}</Detail><p className="text-sm leading-snug"><span className="doux">{u.then}{t.colon}</span>{l.lois[now.code]![2]}</p>
          {now.code === "passage" ? <>{grains(u.from, "a", zones)}{grains(u.and, "b", zones)}</> : ["mission", "treve", "seuil"].includes(now.code) ? grains(u.where, "a", zones) : null}
          {now.code === "transfert" ? grains(u.most, "n", [10, 20, 30, 50].map((n) => [n, String(n)] as const)) : now.code === "seuil" ? grains(u.entry, "n", [20, 40, 60, 80].map((n) => [n, String(n)] as const)) : null}
          {now.code === "epreuves" ? grains(u.clash, "epreuve", closed.map((k) => [k, l.actes[k]![0]] as const)) : now.code === "victoire" ? <Lignes label={u.how} set={(d) => setNow({ code: "victoire", v: d as V })} list={sceaux.loi.VICTOIRES.map((k) => ({ key: k, label: l.victoires[k]![0], note: l.victoires[k]![1], on: now.v.victoire === k, choice: { victoire: k } }))} /> : null}
          <p className="doux text-sm leading-snug">{c.lois.payee(me.prix[now.code])}{now.code === "victoire" ? ` ${c.lois.aRelire}` : ""}</p>
          <button type="button" className="galet" disabled={x.pending} onClick={() => x.geste({ k: "loi", code: now.code, v: now.v }, () => setNow(null))}>{c.lois.proposer}</button>
        </div></> : null}
      </Bloc>
    </>
  );
}
