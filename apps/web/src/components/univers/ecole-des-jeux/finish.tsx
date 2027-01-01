"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, type ecole } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { mets } from "@/i18n/ecole";
import { useE } from "@/i18n/ecole-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Etoile, Sceau, Visage, vignette } from "./art";
import { pl } from "./narration";

const SINCE = "p2-ecole-depuis";
/** La fin : le tableau, ce que la partie laisse, ce qu'il reste à revoir. */
export function Finish({ v }: { v: MatchView }) {
  const t = useE(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : false, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = !!me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100), top = v.seats[end.results.find((r) => r.won)?.seat ?? end.results[0]?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative isolate overflow-hidden px-4 pt-10 pb-14 text-center text-[#eef5ee]", won ? "bg-[var(--lie)]" : "bg-[var(--nuit)]")}>
        <Art svg={vignette(v.mode, 900, 420)} className={cn("absolute inset-0 -z-10 [&>svg]:h-full", won ? "opacity-35" : "opacity-15")} />
        <h1 className="rideau text-5xl sm:text-7xl">{me ? (won ? e.win : draw ? e.draw : e.lose) : e.fini}</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg font-bold">{e.reasons[end.reason] ?? ""}</p>
        {me ? <p className="mt-4 flex justify-center gap-1"><span className="sr-only">{pl(t, e.stars, end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className={end.stars >= k ? "estampe" : ""} style={{ animationDelay: `${250 + k * 200}ms` }}><Etoile sombre on={end.stars >= k} className={k === 2 ? "w-16" : "w-12"} /></span>)}</p> : null}
        <div className="mt-4 flex items-end justify-center gap-4"><Visage look={(won && me ? me : top).look} camp={v.teams ? (won && me ? me : top).team : undefined} className="w-32 sm:w-40" />{won ? <Sceau className="estampe -ml-14 w-20 sm:w-24" /> : null}</div>
        {won && me ? null : <p className="mt-2 font-bold">{end.results.length > 1 ? mets(e.tete, { a: top.name }) : top.name}</p>}
      </div>
      <div className="mx-auto max-w-3xl px-4">
        {me ? (
          <div className="feuillet relative -mt-8 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="titre text-2xl">{t.ranks[now.rank]}</p><p className="font-bold">{mets(e.xp, { n: end.xp })}, {mets(e.merit, { n: end.merit.gained })}</p></div>
            <div className="mt-2 h-3 bg-[var(--papier2)] p-[2px]"><span className="block h-full bg-[var(--vert)]" style={{ width: `${pct(end.merit.points)}%` }} /></div>
            {up ? <p className="cachet vrai mt-3 text-xl">{mets(e.rankUp, { a: t.ranks[now.rank]! })}</p> : now.to ? <p className="mt-1 text-sm">{mets(e.next, { n: now.to - end.merit.points, a: t.ranks[now.rank + 1]! })}</p> : null}
            {end.saison ? <p className="mt-3 border-t border-trait pt-3 font-bold">{end.saison.classee ? mets(e.saison, { a: end.saison.points, b: end.saison.cauris }) : end.saison.reglee ? e.reglee : e.nonClassee}</p> : null}
            {won ? null : <p className="mt-2 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="feuillet mt-6 px-5 py-3 font-bold">{e.rest}</p> : null}
        <div className="mt-7 flex flex-wrap gap-3"><Link href={`/univers/ecole-des-jeux/${v.mode}`} className="plaque prune !min-h-14 !text-xl" data-suite>{e.again}</Link><Link href="/univers/ecole-des-jeux" className="plaque pale !min-h-14">{e.other}</Link></div>
        {end.review.length ? <><h2 className="mt-9 text-2xl">{e.review}</h2><ul className="mt-2 border-t-2 border-encre">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-trait py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm text-encre-2">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-kola-700" : "text-[var(--prune)]")}>{pl(t, mets(e.right, { a: "{n}", b: r.asked }), r.right)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}
        <Secrets v={v} />
        {end.results.length > 1 ? <><h2 className="mt-9 text-2xl">{e.table}</h2><ol className="mt-2 border-t-2 border-encre">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b border-trait py-1.5 pr-2", s.me && "bg-[#d2e6d8] pl-1")}><span className="titre w-9 text-center text-xl">{r.rank}</span><Visage look={s.look} camp={v.teams ? s.team : undefined} className="w-9 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.palmares.moi})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}

/** Ce que chacun cachait : mensonges, faux témoignages, trahisons. L'élève vient en tête, et c'est à lui qu'on le dit. */
function Secrets({ v }: { v: MatchView }) {
  const t = useE(), e = t.end, w = v.world as never;
  const lignes: (readonly [string, number])[][] =
    v.mode === "le-bluff" ? (w as ecole.BluffView).passe.map((x) => [[e.mensonge, x.mensonges], [e.perce, x.perces]])
    : v.mode === "le-jeu-des-mensonges" ? (w as ecole.MensongesView).franc.map((x) => [[e.juste, x.vrai], [e.fausse, x.faux]])
    : v.mode === "la-bataille-des-alliances" || v.mode === "la-reine-du-jeu" ? (w as ecole.AlliancesView | ecole.ReineView).joueurs.map((x) => [[e.tenue, x.tenues], [e.trahison, x.trahies]]) : [];
  if (v.seats.length < 2 || !lignes.some((l) => l.some(([, n]) => n > 0))) return null;
  const order = v.seats.map((s) => s.i).sort((a, b) => Number(b === v.me) - Number(a === v.me)).slice(0, 10);
  return <><h2 className="mt-9 text-2xl">{e.secrets}</h2><ul className="mt-2 border-t-2 border-encre">{order.map((i) => { const s = v.seats[i]!; return <li key={i} className={cn("flex items-center gap-3 border-b border-trait py-1.5 pr-2", s.me && "bg-[#d2e6d8] pl-1")}><Visage look={s.look} camp={v.teams ? s.team : undefined} className="w-9 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b className="block">{s.name}{s.me ? ` (${t.palmares.moi})` : ""}</b><span className="tabular-nums">{lignes[i]!.map(([p, n]) => pl(t, p, n)).join(", ")}</span></span></li>; })}</ul></>;
}
