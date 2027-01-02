"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Body, Bust, COLORS, FLUO, Hoops, LIME, Medal, Mots } from "./art";
import { useS } from "./text";

const SINCE = "p2-selection-depuis";
/** La fin. Gagné : le stade s'allume autour du joueur. Perdu : un genou à terre, un seul projecteur. Puis ce que la partie laisse. */
export function Finish({ v, volume }: { v: MatchView; /** La scène en volume reste visible derrière le titre. */ volume?: boolean }) {
  const t = useS(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100);
  const best = end.results.find((r) => r.won) ?? end.results[0], star = me ?? v.seats[best?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative isolate flex min-h-[66vh] flex-col items-center justify-between overflow-hidden px-4 pt-9 text-center", volume ? "min-h-[80dvh] pb-10" : won ? "bg-[var(--terre)]" : "bg-[var(--nuit)]")}>
        {volume ? null : won ? <div aria-hidden className="absolute top-[62%] left-1/2 -z-10 size-[170vmax] -translate-1/2 rounded-full" style={{ background: "repeating-radial-gradient(circle, #b93d17 0 3vmax, #f7f5ef 3vmax 3.4vmax, #b93d17 3.4vmax 6.4vmax, #96300f 6.4vmax 9.6vmax)" }} />
          : <div aria-hidden className="allume absolute inset-0 -z-10" style={{ background: "conic-gradient(from 158deg at 50% -8%, transparent 0 10deg, #1d2450 10deg 34deg, transparent 34deg)" }} />}
        {won && !volume ? [0, 1, 2].map((k) => <i key={k} aria-hidden className="onde absolute bottom-0 left-1/2 -z-10 -ml-[16rem] size-[32rem] rounded-full border-[10px] border-[var(--citron)]" style={{ animationDelay: `${k * 0.8}s` }} />) : null}
        <div><h1 className="gong rounded-2xl bg-[var(--nuit)] px-6 py-5 text-[clamp(1.9rem,9vw,4.4rem)]"><Mots colors={won ? FLUO : LIME} className="justify-center">{won ? e.win : draw ? e.draw : e.lose}</Mots></h1>
          <p className="mt-4 text-lg font-bold">{e.reasons[end.reason] ?? ""}</p>
          {me ? <p className="gong mt-4 inline-block rounded-full bg-[var(--nuit)] px-5 py-2.5" style={{ animationDelay: "0.35s" }}><Hoops n={end.stars} text={t.card.stars(end.stars)} className="w-12" /></p> : null}</div>
        {volume ? null : <Body look={star.look} pose={won ? "gagne" : draw ? "bras" : "genou"} bib={v.teams && star.team ? COLORS.ciel : COLORS.citron} aura={won ? 3 : 0} n={star.i + 1} className={cn("leve -mb-3", won ? "w-80 sm:w-96" : "w-52 sm:w-64")} />}
      </div>

      <div className={cn("mx-auto max-w-3xl px-4", volume && "max-w-none bg-[var(--nuit)] pb-10 shadow-[0_-3rem_4rem_#0b0e20] *:mx-auto *:max-w-3xl")}>
        {me ? (
          <div className="papier-chaux relative -mt-4 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="large text-3xl">{t.ranks[now.rank]}</p><p className="text-lg font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p></div>
            <div className="relative mt-3 h-4 overflow-hidden rounded-full bg-craie-2 shadow-[0_0_0_2px_var(--chaux),0_0_0_4px_var(--nuit)]"><span className="absolute inset-y-0 left-0 bg-[var(--braise)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--terre)]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            {up ? <p className="gong large mt-4 inline-block rounded-full bg-encre px-4 py-1.5 text-xl text-craie-jaune">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="mt-2 text-sm font-bold">{t.card.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            {won ? <p className="mt-4 flex items-center gap-3 leading-tight"><Medal mode={v.mode} className="w-14" /><span><span className="block text-sm">{e.object}</span><b>{t.items[v.mode]}</b></span></p> : <p className="mt-2 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="mt-5 rounded-xl bg-[var(--nuit3)] px-5 py-3 font-bold">{e.rest}</p> : null}
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-5 pl-1.5"><Link href={`/univers/selection/${v.mode}`} className="depart !min-h-14 !text-xl" data-suite>{e.again}</Link><Link href="/univers/selection" className="depart chaux !min-h-14">{e.other}</Link></div>

        {end.review.length ? <><h2 className="mt-10 text-2xl">{e.review}</h2><ul className="mt-3 border-t-3 border-craie-blanche">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--nuit3)] py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm opacity-80">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-craie-jaune" : "text-craie-rose")}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}

        {end.results.length > 1 ? <><h2 className="mt-10 text-2xl">{e.table}</h2><ol className="mt-3 border-t-3 border-craie-blanche">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b border-[var(--nuit3)] py-1.5 pr-3", s.me && "bg-[var(--citron)] pl-2 text-encre")}><span className="large w-8 text-center text-xl tabular-nums">{r.rank}</span><Bust look={s.look} team={v.teams ? s.team : s.me ? 0 : 1} className="w-10 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}
