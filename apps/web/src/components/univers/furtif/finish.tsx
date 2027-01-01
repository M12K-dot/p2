"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, type CampsView } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { AfterNeuf, hiddenEnd } from "./fin-neuf";
import { Agent, Art, Lettres, PIECE, Star, dummySvg, frame } from "./art";

const SINCE = "p2-furtif-depuis";
/** La fin : une mise en scène pour la victoire, une autre pour la défaite, puis ce que la partie laisse. */
export function Finish({ v, volume }: { v: MatchView; /** La scène en volume reste visible derrière le titre. */ volume?: boolean }) {
  const t = useU().f, e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100);
  const kind = v.mode === "la-cible" ? (v.world as { kind: number }).kind : null, best = end.results.find((r) => r.won) ?? end.results[0], secret = hiddenEnd(v, t), star = me && (won || !best || secret) ? me : v.seats[best?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const href = `/univers/classe-furtive/${v.mode}`;
  return (
    <section aria-live="polite" className="pb-10">
      <div className={cn("relative isolate flex min-h-[64vh] flex-col items-center justify-end overflow-hidden px-4 pt-8 text-center", volume ? "nuit min-h-[76dvh] justify-start pb-12" : won ? "bg-[var(--rouge)]" : draw ? "bg-[var(--jade)]" : "bg-[#120b16] nuit")}>
        {volume ? null : won ? <div aria-hidden className="tourne absolute top-1/2 left-1/2 -z-10 size-[260vmax] -translate-x-1/2 -translate-y-1/2 opacity-90" style={{ background: "repeating-conic-gradient(#ffc61a 0 10deg, transparent 10deg 20deg)", marginLeft: "-130vmax", marginTop: "-130vmax", translate: "none" }} />
          : draw ? null : <div aria-hidden className="absolute inset-0 -z-10" style={{ background: "conic-gradient(from 160deg at 50% -6%, #3b2542 0 16deg, #5b3a66 16deg 24deg, #3b2542 24deg 40deg, transparent 40deg)" }} />}
        <h1 className={cn("text-[clamp(2.4rem,11vw,5.4rem)]", won ? "iris" : "tombe")}><Lettres inks={won ? [1, 2, 1, 3] : [4, 2, 4, 0]} className="justify-center">{secret ? secret.title : won ? e.win : draw ? e.draw : e.lose}</Lettres></h1>
        <p className={cn("feuille mt-4 px-4 py-2 text-lg font-bold", won && !volume ? "" : "text-encre", volume && "mt-auto")}>{secret ? secret.why : e.reasons[end.reason] ?? ""}</p>
        {me ? <p className={cn("mt-4 flex gap-2 px-5 py-2", won || volume ? "feuille [--papier:#1d1420]" : "")}><span className="sr-only">{t.file.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className={end.stars >= k ? "frappe" : "opacity-60"} style={{ animationDelay: `${300 + k * 220}ms` }}><Star on={end.stars >= k} className={cn(k === 2 ? "w-20 -translate-y-2" : "w-16", end.stars >= k ? "" : "invert")} /></span>)}</p> : null}
        <div className={cn("mt-2 flex items-end justify-center", volume && "hidden")}>
          {won || v.mode !== "la-cible" ? <Agent look={star.look} team={v.teams ? star.team : undefined} className={cn("w-56 sm:w-72", won ? "monte" : "opacity-90")} /> : <Art svg={dummySvg(kind ?? 0)} className="oscille w-52 sm:w-64" />}
        </div>
      </div>

      <div className={cn("mx-auto max-w-3xl px-4", volume && "bg-[var(--jaune)] pb-8 text-encre shadow-[0_-2rem_4rem_#07050a]")}>
        {me ? (
          <div className="feuille -mt-6 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="affiche text-4xl">{t.ranks[now.rank]}</p><p className="text-lg font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p></div>
            <div className="relative mt-2 h-5 bg-encre p-[3px]"><span className="block h-full bg-[var(--jade)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-[3px] left-[3px] bg-[var(--rouge)]" style={{ width: `calc(${up ? 0 : pct(end.merit.points - end.merit.gained)}% - 3px)` }} /></div>
            {up ? <p className="frappe mt-3 inline-block border-4 border-[#a92412] px-3 py-1 text-2xl text-[#a92412] affiche">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="mt-1 text-sm font-bold">{t.file.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            {won ? <div className="mt-3 flex items-center gap-3">{[v.mode, ...(kind === null ? [] : [`cible-${kind}`])].map((k) => <span key={k} className="flex items-center gap-2 text-sm leading-tight font-bold"><Art svg={PIECE[k] ?? frame(60, 60, "")} className="w-12" />{t.file.item[k]}</span>)}</div> : <p className="mt-2 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="feuille mt-6 px-5 py-3 font-bold [--papier:#c0e6da]">{e.rest}</p> : null}
        <div className="mt-7 flex flex-wrap gap-3"><Link href={href} className="ticket !min-h-14 !text-2xl" data-suite>{e.again}</Link><Link href="/univers/classe-furtive" className="ticket encre !min-h-14">{e.other}</Link></div>
        {v.mode === "les-deux-camps" ? <Dilemma v={v} /> : null}
        <AfterNeuf v={v} />

        {end.review.length ? <><h2 className="mt-9 text-3xl">{e.review}</h2><ul className="mt-2 border-t-2 border-encre">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b-2 border-encre py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm text-encre-2">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-[#0a5748]" : "text-[#a92412]")}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="min-h-11 content-center font-bold underline decoration-2 underline-offset-4">{e.lesson}</Link> : null}</li>)}</ul></> : null}

        {end.results.length > 1 ? <><h2 className="mt-9 text-3xl">{e.table}</h2><ol className="mt-2 border-t-2 border-encre">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b-2 border-encre py-1 pr-2", s.me && "bg-[#1d1420] pl-1 text-craie-jaune")}><span className="affiche w-8 text-center text-2xl">{r.rank}</span><Agent look={s.look} team={v.teams ? s.team : undefined} className="w-10 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}
/** Les masques sont tombés : qui était où, et pourquoi le dilemme n'a pas de mauvaise réponse. */
function Dilemma({ v }: { v: MatchView }) {
  const t = useU().f, w = v.world as CampsView, d = t.dilemmas[w.dilemma]!;
  return <div className="mt-9"><h2 className="text-3xl">{d.q}</h2><div className="mt-3 grid gap-4 sm:grid-cols-2">{[d.a, d.b].map((x, c) => <div key={x} className="border-t-8 pt-2" style={{ borderColor: c ? "#0f7f68" : "#e4361f" }}><p className="font-bold">{x}</p><p className="text-sm">{t.camps[c]}{t.colon}{v.seats.filter((_, i) => w.agents[i]!.camp === c).map((s) => s.short).join(", ")}</p></div>)}</div></div>;
}
