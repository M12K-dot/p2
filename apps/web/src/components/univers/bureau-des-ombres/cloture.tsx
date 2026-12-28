"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ombres, rankOf } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useB } from "@/i18n/bureau-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, DAWN, Detective, Medal, STAMP, Suspect, cover } from "./art";
import { block, optionName, plainLook, type B } from "./recit";
import { useLocale } from "@/i18n/client";

/** Modes où chacun gagne ou perd pour soi : on peut perdre une affaire que quelqu'un d'autre a résolue. */
const OWN = new Set(["la-liste-des-suspects", "le-temoin-mystere", "l-alibi-parfait", "le-faux-coupable", "le-dossier-incomplet", "le-code-secret", "la-conference-de-presse", "le-dernier-detective", "le-cas-impossible"]);
const SINCE = "p2-ombres-depuis";
/** Ce que l'affaire cachait, en une phrase. */
function truth(v: MatchView, b: B, lang: "fr" | "en"): { text: string; more?: string[]; face?: ombres.Suspect } | null {
  const t = b.end.truth, q = b.suite, u = q.truth;
  switch (v.mode) {
    case "la-liste-des-suspects": case "la-guerre-des-detectives": { const w = v.world as ombres.ListeView | ombres.GuerreView; if (w.culprit === null) return null; const f = w.suspects[w.culprit]!; return { text: t.person(b.names[f.who]!), face: f }; }
    case "le-criminel-cache": { const w = v.world as ombres.CriminelView; return w.liar === null ? null : { text: t.criminal(v.seats[w.liar]!.short) }; }
    case "le-tribunal": { const w = v.world as ombres.TribunalView; return w.truth === null ? null : { text: t.trial(w.truth > 0, Math.abs(w.truth)) }; }
    case "le-temoin-mystere": { const w = v.world as ombres.TemoinView; return w.truth === null ? null : { text: t.witness(w.dims.map((d, k) => [b.places, b.hours, b.things][d]![w.truth![k]!]!).join(", ")) }; }
    case "l-alibi-parfait": { const w = v.world as ombres.AlibiView; if (!w.liar) return null; const p = w.people[w.liar.who]!, x = p.lines[w.liar.leg], y = p.lines[w.liar.leg + 1]; if (!x || !y) return null; const real = (l: { at: number; time: number }) => l.time - (w.clock?.at === l.at ? w.clock.late : 0); return { text: t.alibi(b.names[p.who]!, b.places[x.at]!, b.places[y.at]!, real(y) - real(x), ombres.walk(x.at, y.at)) }; }
    case "les-informations-confidentielles": { const w = v.world as ombres.ConfidentielView; if (!w.truth) return null; const who = w.options[0]![w.truth[0]!]!; return { text: t.witness(w.truth.map((k, d) => optionName(b, d, w.options[d]![k]!)).join(", ")), face: { who, t: plainLook(who) } }; }
    case "le-faux-coupable": { const w = v.world as ombres.FauxView; return w.truth && { text: w.truth.map((r, i) => u.flaw(i + 1, q.steps[r.step]!, q.flaws[r.kind]![0].toLowerCase())).join(" "), more: w.truth.map((r) => `« ${q.line(r.step, r.line, r)} » ${q.flaws[r.kind]![1]}`) }; }
    case "le-dossier-incomplet": return { text: u.sewn };
    case "la-course-aux-preuves": { const w = v.world as ombres.CourseView, n = (k: 0 | 1) => w.sides[k]!.held.reduce((a, x) => a + x, 0); return { text: u.took(n(0), n(1)) }; }
    case "le-code-secret": { const w = v.world as ombres.CodeView; return w.plain && { text: u.code(w.plain[lang]) }; }
    case "l-infiltre": { const w = v.world as ombres.InfiltreView; return w.den === null || w.spy === null || w.lure === null ? null : { text: u.spy(block(w.den), v.seats[w.spy]!.short, block(w.lure)) }; }
    case "la-conference-de-presse": { const w = v.world as ombres.PresseView, miss = w.past.filter((p) => p.said !== 3 && p.said !== p.nature); return { text: miss.length ? u.press : u.pressAll, more: miss.map((p) => `« ${q.lines[p.line]} » ${q.natures[p.nature]}.`) }; }
    case "le-dernier-detective": { const w = v.world as ombres.DernierView; return w.last && { text: u.last(b.names[w.last.who]!), face: { who: w.last.who, t: plainLook(w.last.who) } }; }
    case "le-cas-impossible": { const w = v.world as ombres.ImpossibleView, s = q.seasons[w.season % q.seasons.length]!; return w.grid && { text: s.chapters[w.chapter]!.end, more: w.who.map((x, p) => `${b.names[x]}${b.colon}${w.options.map((o, c) => optionName(b, c + 1, o[w.grid![c]![p]!]!)).join(", ")}`) }; }
    default: return null;
  }
}
/** La clôture : l'aube si l'affaire est résolue, une silhouette qui s'éloigne sous la pluie sinon. */
export function Cloture({ v }: { v: MatchView }) {
  const b = useB(), lang = useLocale(), e = b.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false), what = truth(v, b, lang), role = v.mode === "le-tribunal" && me && (v.world as ombres.TribunalView).mine !== "jury";
  const old = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = !!me && now.rank > old.rank, pct = (x: number) => (now.to ? Math.max(0, Math.min(100, ((x - now.from) / (now.to - now.from)) * 100)) : 100), star = me && (won || !end.results.length) ? me : v.seats[(end.results.find((r) => r.won) ?? end.results[0])?.seat ?? 0]!;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const title = won ? e.win : draw ? e.draw : e.lose;
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("relative isolate overflow-hidden", won ? "text-[var(--noir)]" : "bg-[var(--nuit)]")}>
        {won ? <Art svg={cover(DAWN)} className="ouvre absolute inset-0 -z-10 [&>svg]:h-full" /> : <i aria-hidden className="pluie absolute inset-0 -z-10 block" />}
        <div className="mx-auto grid max-w-5xl gap-x-8 px-4 pt-8 sm:grid-cols-[1.25fr_1fr] sm:items-end sm:pt-14">
          <div className="pb-6 sm:pb-12">
            <h1 className="text-[clamp(2.5rem,10vw,5rem)]">{won ? <span className="store noir">{title}</span> : <span className="store">{title}</span>}</h1>
            <p className="mt-3 text-xl leading-snug font-bold">{me && !end.mine && end.won && OWN.has(v.mode) ? b.suite.elsewhere : e.reasons[role ? `avocat-${won ? "suivi" : "perdu"}` : end.reason] ?? ""}</p>
            {me ? <p className="mt-5 flex items-end gap-2"><span className="sr-only">{b.file.stars(end.stars)}</span>{[1, 2, 3].map((k) => <span key={k} className="pose" style={{ animationDelay: `${250 + k * 200}ms` }}><Medal on={end.stars >= k} className={k === 2 ? "w-20" : "w-16"} /></span>)}</p> : null}
          </div>
          <div className={cn("relative mx-auto w-56 sm:w-80", won ? "pose" : draw ? "" : "part")}>
            {won || !what?.face ? <Detective look={star.look} team={v.teams ? star.team : undefined} /> : <Suspect who={what.face.who} t={what.face.t} />}
            {won ? <Art svg={STAMP} className="tamponne absolute -right-3 bottom-8 w-24" /> : null}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4">
        <div className="papier grid gap-x-10 gap-y-5 px-5 py-5 sm:grid-cols-2 sm:px-8">
          {what ? <div className="flex items-start gap-4">{what.face ? <Suspect who={what.face.who} t={what.face.t} className="w-20 shrink-0 bg-[var(--brouillard)]" /> : null}<div><h2 className="text-xl">{e.solution}</h2><p className="deposition mt-1 text-lg leading-snug">{what.text}</p>{what.more?.length ? <ul className="mt-2 space-y-1.5">{what.more.map((x, i) => <li key={i} className="deposition border-l-[3px] border-[var(--rouge)] pl-2.5 leading-snug">{x}</li>)}</ul> : null}</div></div> : null}
          {me ? <div><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="plaque text-2xl">{b.ranks[now.rank]}</span><span className="font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</span></p>
            <div className="relative mt-2 h-3 bg-[var(--brouillard)]"><span className="absolute inset-y-0 left-0 bg-[var(--rouge)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--noir)]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            <p className="mt-1.5 text-sm font-bold">{up ? e.rankUp(b.ranks[now.rank]!) : now.to ? b.file.next(now.to - end.merit.points, b.ranks[now.rank + 1]!) : b.file.top}</p>
            {won ? null : <p className="mt-2 leading-snug">{e.loseNote}</p>}</div> : null}
        </div>
        {rest ? <p className="mt-5 border-l-[5px] border-[var(--lampe)] pl-4 font-bold">{e.rest}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3"><Link href={`/univers/bureau-des-ombres/${v.mode}`} className="faisceau !min-h-14 !text-xl" data-suite>{e.again}</Link><Link href="/univers/bureau-des-ombres" className="faisceau encre !min-h-14">{e.other}</Link></div>
        <div className="mt-9 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {end.review.length ? <div><h2 className="text-2xl">{e.review}</h2><ul className="mt-2 space-y-1.5">{end.review.map((r) => <li key={r.skill} className="papier flex flex-wrap items-center gap-x-4 px-4 py-2" style={{ borderLeft: `5px solid ${r.right === r.asked ? "var(--color-kola-500)" : "var(--rouge)"}` }}><span className="min-w-44 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {e.right(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien">{e.lesson}</Link> : null}</li>)}</ul></div> : null}
          {end.results.length > 1 ? <div><h2 className="text-2xl">{e.table}</h2><ol className="mt-2 space-y-1">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-end gap-3 pr-4 leading-tight", s.me ? "bg-[var(--lampe)] text-[var(--noir)]" : "bg-[var(--nuit)]")}><span className="plaque w-10 self-center text-center text-xl">{r.rank}</span><Detective look={s.look} team={v.teams ? s.team : undefined} className="w-11 shrink-0" /><span className="min-w-0 flex-1 self-center font-bold">{s.name}{s.me ? ` (${b.play.you})` : ""}</span><span className="self-center tabular-nums">{r.score} {e.points}</span></li>; })}</ol></div> : null}
        </div>
      </div>
    </section>
  );
}
