"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { sceaux } from "@p2/pedagogy/client";
import { rankOf } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Eleve, Fleur, paysage, plein, relique } from "./art";

const SINCE = "p2-academie-depuis", ALONE = new Set(["techniques-maudites", "domaine-absolu", "reliques-maudites", "eclair-noir", "entrainement-des-exorcistes", "la-loi-des-barrieres"]);
/** La fin : la brume se lève ou elle gagne, puis ce que la soirée laisse. */
export function Finish({ v, back, volume }: { v: MatchView; back: string; /** La scène en volume reste visible derrière le titre. */ volume?: boolean }) {
  const t = useA(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100), solo = ALONE.has(v.mode), seance = v.mode === "entrainement-des-exorcistes";
  const best = end.results[0], crew = v.mode === "echange-entre-ecoles" && me ? ((v.world as sceaux.EchangeView | null)?.crews.find((c) => c.seats.includes(me.i))?.seats ?? null) : null, front = me ? [me, ...v.seats.filter((s) => !s.me && (crew ? crew.includes(s.i) : !v.teams || s.team === me.team))] : best ? [v.seats[best.seat]!] : v.seats, group = (solo ? front.slice(0, 1) : front.slice(0, 3)), line = group.length === 3 ? [group[1]!, group[0]!, group[2]!] : group;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative isolate flex flex-col items-center overflow-hidden px-4 pt-10 text-center", volume ? "min-h-[78dvh] justify-start pb-12" : "min-h-[62vh] justify-end")}>
        {volume ? null : <Art svg={plein(paysage(1000, 640), "xMidYMax")} className={cn("absolute inset-0 -z-20 [&>svg]:h-full", won || draw ? "" : "grayscale-[0.55] brightness-[0.55]")} />}
        {won || draw || volume ? null : <div aria-hidden className="derive absolute -inset-x-10 bottom-0 -z-10 h-3/4 bg-[radial-gradient(60%_70%_at_30%_75%,rgb(143_192_178/0.5),transparent),radial-gradient(55%_60%_at_78%_85%,rgb(143_192_178/0.42),transparent)]" />}
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-3/5 bg-[linear-gradient(rgb(6_26_29/0.72),transparent)]" />
        <h1 className="leve text-[clamp(2.6rem,11vw,5.6rem)]">{solo && !draw ? (won ? (seance ? e.win : e.first) : e.notFirst) : won ? e.win : draw ? e.draw : e.lose}</h1>
        <p className={cn("leve text-lg", volume ? "mt-2 max-w-[26ch] [text-shadow:0_1px_8px_#000]" : "mt-3")} style={{ animationDelay: "120ms" }}>{e.reasons[seance && me ? (won ? "seance-tenue" : "seance-courte") : end.reason] ?? ""}</p>
        {me ? <p className={cn("flex items-end", volume ? "mt-auto pt-4" : "mt-4")}><span className="sr-only">{t.file.stars(end.stars)}</span>{(volume && !end.stars ? [] : [1, 2, 3]).map((k) => <span key={k} className={cn(end.stars >= k && "pose", k === 2 && "-translate-y-3")} style={{ animationDelay: `${300 + k * 220}ms` }}><Fleur on={end.stars >= k} className={k === 2 ? "w-20 sm:w-24" : "w-16 sm:w-20"} /></span>)}</p> : null}
        <div className={cn("mt-3 flex items-end justify-center", volume && "hidden")}>{line.map((s) => <Eleve key={s.i} look={s.look} team={v.teams ? s.team : undefined} className={cn(s === group[0] ? "z-10 w-48 sm:w-60" : "-mx-6 w-36 opacity-90 sm:w-44", won && "leve")} />)}</div>
      </div>
      <div className={cn("mx-auto max-w-3xl px-4", volume && "rounded-t-[2rem] bg-[var(--abysse)] pb-10 shadow-[0_-2rem_4rem_#04090a]")}>
        {me ? (
          <div className="voile z-10 -mt-7 px-6 py-6 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><p className="ample text-2xl sm:text-3xl">{t.ranks[now.rank]}</p><p className="text-[var(--aube)]">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p></div>
            <div className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--abysse)]"><span className="absolute inset-y-0 left-0 rounded-full bg-[var(--citron)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 rounded-full bg-[var(--lagune)]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            {up ? <p className="pose ample mt-3 text-xl text-[var(--citron)]">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="doux mt-2 text-sm">{t.file.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            {won ? <div className="mt-4 flex items-center gap-3"><Art svg={relique(v.mode)} className="pose w-16" /><p className="leading-snug"><span className="doux block text-sm">{e.item}</span>{t.file.item[v.mode]}</p></div> : <p className="doux mt-3 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="mt-5 rounded-3xl bg-[rgb(246_201_160/0.16)] px-5 py-4 leading-snug">{e.rest}</p> : null}
        <div className="mt-7 flex flex-wrap gap-3">{me ? <Link href={`/univers/academie-des-sceaux/${v.mode}`} className="galet !min-h-14 !text-xl" data-suite>{e.again}</Link> : null}<Link href={me ? "/univers/academie-des-sceaux" : back} className="galet creux !min-h-14">{e.other}</Link></div>
        {end.review.length ? <><h2 className="mt-10 text-2xl">{e.review}</h2><ul className="mt-3 divide-y divide-[rgb(143_192_178/0.28)]">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="doux block text-sm">{r.subject}</span></span><span className={r.right === r.asked ? "text-[var(--citron)]" : "text-[var(--aube)]"}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}
        {end.results.length > 1 ? <><h2 className="mt-10 text-2xl">{e.table}</h2><ol className="mt-3 space-y-1.5">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 rounded-full py-1 pr-5 pl-1.5", s.me ? "bg-[var(--citron)] font-semibold text-[#10231c]" : "bg-[rgb(23_80_78/0.45)]")}><span className="block size-11 shrink-0 overflow-hidden rounded-full bg-[var(--sarcelle)] px-1 pt-1"><Eleve look={s.look} team={v.teams ? s.team : undefined} /></span><span className="ample w-6 text-center text-lg">{r.rank}</span><span className="min-w-0 flex-1 truncate">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}
