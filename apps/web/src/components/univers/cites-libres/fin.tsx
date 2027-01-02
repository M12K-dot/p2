"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useC } from "@/i18n/cites-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { traceAction } from "@/app/univers/cites-libres/trace";
import type { Trace } from "@/server/univers/cites/monde";
import { useAmbiance } from "./ambiance";
import { Art, Etoile, Joueur, archipel, cover } from "./art";
import { EQUIPE, campDe } from "./recit";

const SINCE = "p2-cites-depuis", NULS = new Set(["ponts-egaux"]);
/** Le bilan : l'aube se lève sur une partie gagnée ; sinon la nuit tombe, et les lampes restent allumées. */
export function Fin({ v }: { v: MatchView }) {
  const p = useC(), e = p.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = NULS.has(end.reason), won = me ? end.mine : end.won, [rest, setRest] = useState(false), [trace, setTrace] = useState<Trace | null>(null), joue = me !== null;
  // le monde ne dit que ce qui y est vraiment entré
  useEffect(() => { if (!joue) return; let gone = false; traceAction(v.id).then((x) => { if (!gone) setTrace(x); }, () => {}); return () => { gone = true; }; }, [v.id, joue]);
  const old = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = !!me && now.rank > old.rank, width = now.to ? Math.max(0, Math.min(100, ((end.merit.points - now.from) / (now.to - now.from)) * 100)) : 100, star = me && (won || !end.results.length) ? me : v.seats[(end.results.find((r) => r.won) ?? end.results[0])?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "bravo" : "cloche");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const title = won ? (EQUIPE.has(v.mode) && v.seats.length > 1 ? e.winTeam : e.win) : draw ? e.draw : e.lose, fiche = p.modes[v.mode];
  return (
    <section aria-live="polite" className="pb-14">
      <div className="relative isolate overflow-hidden">
        <Art svg={cover(archipel(won ? "aube" : "nuit"))} className="absolute inset-0 -z-10 [&>svg]:h-full" />
        <div className="mx-auto grid max-w-5xl gap-x-8 px-4 pt-32 pb-8 sm:grid-cols-[1.3fr_1fr] sm:items-end sm:pt-52">
          <div className="bloc mr-2 px-5 py-5 sm:px-7">
            <h1 className="decoupe encre text-[clamp(2.1rem,8vw,3.8rem)]">{title}</h1>
            <p className="mt-4 text-xl leading-snug font-bold">{p.reasons[end.reason] ?? ""}</p>
            {me ? <p className="mt-4 flex items-end gap-1.5"><span className="sr-only">{p.file.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className="surgit" style={{ animationDelay: `${250 + k * 220}ms` }}><Etoile on={end.stars >= k} className={k === 2 ? "w-16" : "w-12"} /></span>)}</p> : null}
          </div>
          <div className={cn("mx-auto w-28 max-sm:hidden sm:w-44", won ? "surgit" : "")}><Joueur look={star.look} camp={campDe(v, star.i)} /></div>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 pt-7">
        {me ? <div className="bloc clair mr-2 px-5 py-4 sm:px-7"><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="titre text-2xl">{p.ranks[now.rank]}</span><span className="font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</span></p>
          <span className="jauge mt-2"><i style={{ width: `${width}%` }} /></span>
          <p className="mt-1.5 text-sm font-bold">{up ? e.rankUp(p.ranks[now.rank]!) : now.to ? p.file.next(now.to - end.merit.points, p.ranks[now.rank + 1]!) : p.file.top}</p>
          {won ? null : <p className="mt-2 leading-snug">{e.loseNote}</p>}</div> : null}
        {trace && fiche ? <div className="bloc jade mt-6 mr-2 flex flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3" data-trace={trace.k}><p className="min-w-56 flex-1 leading-snug">{trace.k === "fait" ? <><b className="block">{e.monde}</b>{fiche.monde}</> : trace.k === "plein" ? e.mondePlein(trace.max) : trace.k === "sans" ? e.mondeSans : e.mondeRien}</p><Link href={`/univers/cites-libres/${trace.k === "sans" ? "guilde" : "monde"}${trace.portee === "classe" ? "?portee=classe" : ""}`} className="lien">{trace.k === "sans" ? e.mondeChoisir : e.mondeVoir}</Link></div> : null}
        {rest ? <p className="mt-6 bg-[var(--color-soleil-100)] px-4 py-3 font-bold">{e.rest}</p> : null}
        <div className="mt-8 flex flex-wrap gap-4"><Link href={`/univers/cites-libres/${v.mode}`} className="planche !min-h-14 !text-xl" data-suite>{e.again}</Link><Link href="/univers/cites-libres" className="planche indigo !min-h-14">{e.other}</Link></div>
        <div className="mt-10 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {end.review.length ? <div><h2 className="text-2xl">{e.review}</h2><ul className="mt-3 space-y-3">{end.review.map((r) => <li key={r.skill} className="bloc clair mr-2 flex flex-wrap items-center gap-x-4 px-4 py-2.5"><i aria-hidden className={cn("block size-3.5 shrink-0 rotate-45", r.right === r.asked ? "bg-[var(--color-kola-500)]" : "bg-[var(--corail)]")} /><span className="min-w-40 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {e.right(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></div> : null}
          {end.results.length > 1 ? <div><h2 className="text-2xl">{e.table}</h2><ol className="mt-3 space-y-1.5">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 py-1 pr-4 pl-2 leading-tight", s.me ? "bg-[#ffd988]" : "bg-[#fffaf1]")}><span className="titre w-8 text-center text-xl">{r.rank}</span><Joueur look={s.look} camp={campDe(v, s.i)} className="w-9 shrink-0" /><span className="min-w-0 flex-1 font-bold">{s.name}{s.me ? ` (${p.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></div> : null}
        </div>
      </div>
    </section>
  );
}
