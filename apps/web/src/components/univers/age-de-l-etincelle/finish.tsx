"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, type EnergieView, type InventionsView, type RenaissanceView, type RessourcesView } from "@p2/pedagogy/client";
import type { Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { MathText } from "@/components/learning/math-text";
import { useE } from "@/i18n/etincelle-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Artisan, Fumeron, Objet, Poutres, Spark, TEAMS, Tison } from "./art";
import { PIECE } from "./dessins";

const SINCE = "p2-etincelle-depuis", HUB = "/univers/age-de-l-etincelle";
/** La fin : la vallée s'éclaire ou reste dans le noir, puis ce que la partie laisse. */
export function Finish({ v }: { v: MatchView }) {
  const t = useE(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100);
  const best = end.results.find((r) => r.won) ?? end.results[0], star = me ?? v.seats[best?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative isolate flex min-h-[62vh] flex-col items-center overflow-hidden px-4 pt-8 text-center", won ? "bg-[#c9622a]" : "e-sombre bg-[#1d2433] text-[#f1f4ea]")}>
        {won ? <div aria-hidden className="e-roue absolute top-[62%] left-1/2 -z-10 -mt-[130vmax] -ml-[130vmax] size-[260vmax]" style={{ background: "repeating-conic-gradient(#f3cf3c 0 11deg, transparent 11deg 22.5deg)" }} />
          : <div aria-hidden className="e-braise absolute inset-x-0 bottom-0 -z-10 h-1/2" style={{ background: "radial-gradient(ellipse at 50% 100%, #8a3d17 0 18%, #4b2415 18% 36%, #2b2230 36% 56%, transparent 56%)" }} />}
        <h1 className={cn("w-full text-[clamp(2.4rem,11vw,5.6rem)]", won ? "e-frappe" : "e-pose")}><Poutres ink={won ? "craie" : draw ? "soufre" : "fonte"} className="justify-center">{won ? e.win : draw ? e.draw : e.lose}</Poutres></h1>
        <p className="e-dalle mt-5 max-w-lg px-6 py-3 text-lg leading-snug font-bold">{e.reasons[end.reason] ?? ""}</p>
        {me ? <p className="mt-4 flex items-end justify-center"><span className="sr-only">{t.book.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className={end.stars >= k ? "e-frappe" : ""} style={{ animationDelay: `${300 + k * 240}ms` }}><Spark on={end.stars >= k} className={cn(k === 2 ? "w-24" : "w-18", end.stars < k && !won && "invert")} /></span>)}</p> : null}
        <div className="mt-auto flex items-end justify-center gap-1">
          <Tison className="w-28 sm:w-36" /><Artisan look={star.look} tool="marteau" team={v.teams ? star.team : undefined} className={cn("w-32 sm:w-44", won && "e-leve")} /><Fumeron className="w-20 sm:w-24" />
        </div>
      </div>
      <div className="mx-auto max-w-3xl border-t-[6px] border-encre px-4 max-sm:border-t-4">
        {me ? (
          <div className="e-dalle mt-6 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><p className="e-titre text-3xl">{t.ranks[now.rank]}</p><p className="text-lg font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p></div>
            <div className="relative mt-3 h-5 border-[3px] border-encre bg-white"><span className="absolute inset-y-0 left-0 bg-[#f3cf3c]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[#c9622a]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            {up ? <p className="e-frappe e-titre mt-3 inline-block border-4 border-encre bg-[#f3cf3c] px-4 py-1.5 text-xl">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="mt-1.5 text-sm font-bold">{t.book.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            {won ? <p className="mt-3 flex items-center gap-3 font-bold"><Art svg={PIECE[v.mode] ?? ""} className="w-14" />{t.book.item[v.mode]}</p> : <p className="mt-2 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="e-dalle mt-5 px-5 py-3 font-bold [--fond:#bfe0d1]">{e.rest}</p> : null}
        <div className="mt-7 flex flex-wrap gap-4"><Link href={`${HUB}/${v.mode}`} className="e-plaque grand" data-suite>{e.again}</Link><Link href={HUB} className="e-plaque fonte !min-h-[3.6rem]">{e.other}</Link></div>
        <Trace v={v} />
        {end.review.length ? <><h2 className="mt-10 text-2xl">{e.review}</h2><ul className="mt-2 border-t-[3px] border-encre">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b-2 border-encre py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm text-encre-2">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-kola-600" : "text-piment-700")}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="e-lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}
        {end.results.length > 1 ? <><h2 className="mt-10 text-2xl">{e.table}</h2><ol className="mt-2 border-t-[3px] border-encre">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b-2 border-encre py-1 pr-2", s.me && "bg-[#f3cf3c] pl-1")}><span className="e-titre w-8 text-center text-xl">{r.rank}</span><Artisan look={s.look} team={v.teams ? s.team : undefined} className="w-9 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}
/** Ce que la partie a bâti, tenu ou perdu : l'état final du monde, propre à chaque mode. */
function Trace({ v }: { v: MatchView }) {
  const t = useE(), row = (xs: { k: ObjetKey; on: boolean; label: string }[]) => <ul className="mt-9 flex flex-wrap items-end gap-3">{xs.map((x) => <li key={x.label} className="w-20 text-center text-xs leading-tight font-bold"><Objet k={x.k} className={cn("mx-auto w-16", !x.on && "opacity-25 grayscale")} />{x.label}</li>)}</ul>;
  switch (v.mode) {
    case "la-renaissance": return row((v.world as RenaissanceView).works.map((w, i) => ({ k: (["foyer", "abri", "outils", "four", "phare"] as const)[i]!, on: w.done, label: t.works[i]! })));
    case "la-crise-energetique": return row((v.world as EnergieView).quarters.map((q, i) => ({ k: (["marche", "ateliers", "maisons", "ecole", "puits", "hopital"] as const)[i]!, on: q.lit, label: t.quartiers[i]! })));
    case "la-course-aux-ressources": { const w = v.world as RessourcesView; return <ul className="mt-9 grid gap-2 sm:grid-cols-2">{w.villages.map((x, i) => ({ x, i })).sort((a, b) => b.x.score - a.x.score).map(({ x, i }) => <li key={i} className="border-l-[10px] bg-white px-3 py-2 leading-snug" style={{ borderColor: TEAMS[i] }}><b>{t.villages[i]}{t.colon}{x.score}</b><span className="block text-sm">{x.stock.map((n, k) => `${n} ${t.kinds[k]}`).join(", ")}. {t.act.lots(x.lots)}.</span></li>)}</ul>; }
    case "la-guerre-des-inventions": { const w = v.world as InventionsView; return <ul className="mt-9 grid gap-2 sm:grid-cols-2">{w.machines.map((m, i) => <li key={i} className="border-l-[10px] bg-white px-3 py-2 leading-snug" style={{ borderColor: TEAMS[i] }}><b>{t.lobby.team[i]}{t.colon}{m.hull}/{w.hullMax}</b><span className="block text-sm">{t.mechs.map((x, k) => `${x} ${String(m.levels[k]!).replace(".", t.colon.startsWith(":") ? "." : ",")}`).join(", ")}</span></li>)}</ul>; }
    default: return null;
  }
}
