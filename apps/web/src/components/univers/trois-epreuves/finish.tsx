"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, type PromotionView } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Candidat, Lanterne, Maitre, Sceau, TRIOS, Tete, echarpeDe, image } from "./art";
import { Notes } from "./choices";

const SINCE = "p2-epreuves-depuis", HOME = "/univers/trois-epreuves";
/** La fin : l'aube ou la nuit sur le val, la lettre des maîtres, puis ce que la partie laisse. */
export function Finish({ v, volume }: { v: MatchView; /** La scène en volume reste visible derrière le titre. */ volume?: boolean }) {
  const t = useE(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100);
  const act = Math.max(0, t.acts.findIndex((x) => x.modes.includes(v.mode))) as 0 | 1 | 2, team = me && TRIOS.has(v.mode) ? v.seats.filter((s) => Math.floor(s.i / 3) === Math.floor(me.i / 3)) : [me ?? v.seats[end.results[0]?.seat ?? 0]!], cast = team.length === 3 ? [team.find((s) => s !== me)!, me!, team.filter((s) => s !== me)[1]!] : team;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className={volume ? "" : "pb-12"}>
      <div className={cn("relative isolate flex flex-col items-center px-4 pt-8 text-center", volume ? "min-h-[82dvh] pb-14" : "min-h-[58vh] justify-end overflow-hidden border-b-4 border-encre")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {volume ? null : <img src={image(won ? "aube" : draw ? "jour" : "soir")} alt="" className={cn("absolute inset-0 -z-10 size-full object-cover object-[50%_30%]", !won && !draw && "brightness-75 saturate-75")} />}
        <h1 className="tablette leve px-7 pt-1 pb-3 text-[clamp(2.8rem,13vw,6rem)]" style={{ background: won ? "#f08a33" : "#f7eed6" }}>{won ? e.win : draw ? e.draw : e.lose}</h1>
        <p className={cn("tablette px-4 py-1.5 text-lg font-bold", volume ? "mt-auto" : "mt-3")}>{e.reasons[end.reason] ?? ""}</p>
        {volume ? null : <div className="mt-2 flex items-end justify-center">{cast.map((s, i) => <Candidat key={s.i} look={s.look} echarpe={echarpeDe(v, s)} pose={won ? "victoire" : "assis"} className={cn("leve", cast.length === 3 ? (i === 1 ? "w-40 sm:w-52" : "w-28 sm:w-36") : "w-52 sm:w-60")} />)}</div>}
      </div>
      <div className={cn("mx-auto max-w-3xl px-5", volume && "border-t-4 border-encre bg-[var(--papier)] pb-12 text-encre")}>
        {me ? <>
          <p className="relative z-10 mx-auto -mt-9 flex w-fit gap-3"><span className="sr-only">{t.file.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className={end.stars >= k ? "scelle" : ""} style={{ animationDelay: `${250 + k * 220}ms` }}><Lanterne on={end.stars >= k} className={cn("balance", k === 2 ? "w-20" : "w-16")} /></span>)}</p>
          <div className="rouleau">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="pinceau text-4xl">{t.ranks[now.rank]}</p><p className="text-lg font-bold">{e.xp(end.xp)}, {e.merits(end.merit.gained)}</p></div>
            <div className="relative mt-2 h-5 overflow-hidden rounded-full border-[2.5px] border-encre bg-white"><span className="absolute inset-y-0 left-0 bg-[var(--kaki)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--mousse)]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            {up ? <p className="scelle pinceau mt-3 inline-block text-3xl text-[#a93f14]">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="mt-1 text-sm font-bold">{t.file.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            <div className="mt-4 flex items-center gap-4 border-t-2 border-trait pt-3"><Maitre i={act} className="w-20 shrink-0" />{won ? <><p className="flex-1 leading-snug font-bold">{e.seal}</p><Sceau mode={v.mode} className="scelle w-16" /></> : <p className="flex-1 leading-snug">{e.loseNote}</p>}</div>
          </div></> : null}
        {v.mode === "la-grande-promotion" && me ? <Lettre v={v} /> : null}
        {rest ? <p className="tablette mt-6 px-5 py-3 font-bold [--fond:#dfeadb]">{e.rest}</p> : null}
        <div className="mt-8 flex flex-wrap items-center gap-4"><Link href={`${HOME}/${v.mode}`} className="galet !min-h-14 !text-2xl" data-suite>{e.again}</Link><Link href={HOME} className="galet clair !min-h-14">{e.other}</Link></div>
        {end.review.length ? <><h2 className="mt-10 text-3xl">{e.review}</h2><ul className="mt-2 border-t-2 border-encre">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b-2 border-trait py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm text-encre-2">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-kola-700" : "text-laterite-700")}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}
        {end.results.length > 1 ? <><h2 className="mt-10 text-3xl">{e.table}</h2><ol className="mt-2 border-t-2 border-encre">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b-2 border-trait py-1 pr-2", s.me && "rounded-lg bg-soleil-100 pl-1")}><span className="pinceau w-9 text-center text-2xl">{r.rank}</span><Tete look={s.look} echarpe={echarpeDe(v, s)} className="w-12 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}
/** La lettre des maîtres : les quatre notes, le point fort, et ce qui attend la prochaine fois. */
function Lettre({ v }: { v: MatchView }) {
  const t = useE(), w = v.world as PromotionView, n = w.notes; if (!n) return null;
  const sorted = (["justesse", "audace", "entraide", "rebond"] as const).slice().sort((x, y) => n[y] - n[x]);
  return <div className="rouleau mt-8 [--fond:#fffaf0]"><h2 className="text-3xl">{t.end.letter[0]}</h2><div className="mt-3"><Notes v={v} /></div><p className="mt-3"><b>{t.end.letter[1]}{t.colon}</b>{t.act.notes[sorted[0]!]!.toLowerCase()}</p><p><b>{t.end.letter[2]}{t.colon}</b>{t.act.notes[sorted[3]!]!.toLowerCase()}</p></div>;
}
