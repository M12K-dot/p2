"use client";
import type { ReactNode } from "react";
import { useC } from "@/i18n/cites-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Blason, Joueur, Signe } from "./art";
import { champs, merge, sujetDe, type Champ, type Draft, type Option } from "./choix";
import { dire, etat, matiere, place, tableau } from "./lecture";

const COULEUR: Record<string, string> = { bois: "#b06a35", pierre: "#7f7a96", grain: "#c98a1c", etoffe: "#4f7fc0", vivres: "#d9822b", savoir: "#4f62b0", tresor: "#b8861c", entente: "#c4567c", lanterne: "#d9801c", harpon: "#d8502f", feu: "#d8502f" };

/** Le tableau des scores, toujours visible quand le mode en a un. */
export function Scores({ v }: { v: MatchView }) {
  const p = useC(), t = tableau(v); if (!t) return null; const top = Math.max(...t.scores);
  const rows = t.par === "guilde" ? t.ens.map((e, k) => ({ k, me: k === t.mine, n: t.scores[k] ?? 0, nom: p.mots.guilde(e), art: <Blason e={e} className="w-8" /> })) : [...v.seats].map((s) => ({ k: s.i, me: s.me, n: t.scores[s.i] ?? 0, nom: s.me ? p.play.you : s.short, art: <Joueur look={s.look} className="w-8" /> })).sort((a, b) => Number(b.me) - Number(a.me) || b.n - a.n).slice(0, 6);
  return <ul aria-label={p.scores} className="grid grid-cols-2 gap-x-4 gap-y-2.5 pr-2 sm:grid-cols-3">{rows.map((r) => <li key={r.k} className={cn("bloc flex items-center gap-2 px-2 py-1.5", r.me ? "peche" : "clair")}>{r.art}<span className="min-w-0 flex-1 text-xs leading-tight font-semibold">{r.nom}{r.n === top && r.n > 0 ? <span className="sr-only"> (1)</span> : null}</span><b className="titre text-xl tabular-nums">{r.n}</b></li>)}</ul>;
}

function Groupe({ label, children, cols }: { label: string; children: ReactNode; cols: string }) { return <div role="group" aria-label={label}><p className="mb-1.5 text-sm font-bold">{label}</p><div className={cn("grid gap-2", cols)}>{children}</div></div>; }
/** Les places d'une carte se choisissent dans une liste : la scène les montre, la liste les dit. */
function Places({ c, label, v, d, set }: { c: Champ; label: string; v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const p = useC(); return <label className="block"><span className="mb-1.5 block text-sm font-bold">{label}</span><select className="carte" data-champ={c.cle} value={d[c.cle] === undefined ? "" : String(d[c.cle])} onChange={(e) => { if (e.target.value !== "") set(merge(v, d, { [c.cle]: Number(e.target.value) })); }}><option value="" disabled>{p.play.touche}</option>{c.options.filter((o) => o.ok).map((o) => { const x = dire(v, c.cle, o.val, d, p); return <option key={String(o.val)} value={String(o.val)}>{x.t}{x.note ? `${p.colon}${x.note}` : ""}</option>; })}</select></label>;
}
function Choix({ o, c, v, d, set }: { o: Option; c: Champ; v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const p = useC(), x = dire(v, c.cle, o.val, d, p);
  return <button type="button" className="carte" data-champ={c.cle} data-val={String(o.val)} aria-pressed={d[c.cle] === o.val} disabled={!o.ok} onClick={() => set(merge(v, d, { [c.cle]: o.val }))}>{x.icone ? <Signe n={x.icone} c={COULEUR[x.icone]} /> : null}<span className="min-w-0">{x.t}{x.note ? <small>{x.note}</small> : null}</span></button>;
}
/** Ce qu'on sait de la partie, et ce qu'on prépare. La scène et la liste touchent les mêmes choix. */
export function Panneau({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; can: boolean }) {
  const p = useC(), lines = etat(v, p), q = can ? sujetDe(v, d) : null, list = can ? champs(v, d) : [];
  return <>
    {lines.length ? <section aria-label={p.play.etat}><ul className="space-y-1 leading-snug">{lines.map((x) => <li key={x}>{x}</li>)}</ul></section> : null}
    {list.map((c) => { const label = p.champs[c.cle] ?? c.cle; return c.cle === "at" ? <Places key={c.cle} {...{ c, label, v, d, set }} /> : <Groupe key={c.cle} label={label} cols={c.cle === "lots" ? "grid-cols-3" : c.options.length === 1 ? "" : "grid-cols-2"}>{c.options.filter((o) => o.ok || c.options.length <= 6).map((o) => <Choix key={String(o.val)} {...{ o, c, v, d, set }} />)}</Groupe>; })}
    {q ? <p className="bloc nuit mr-2 px-3 py-2 leading-snug" aria-live="polite">{p.play.question(matiere(v, q), q.topic)}</p> : null}
  </>;
}
export { place };
