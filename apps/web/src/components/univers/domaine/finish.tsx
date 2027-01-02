"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, type domaine } from "@p2/pedagogy/client";
import { cle, sceau, vignette } from "@p2/game/src/domaine/vignettes";
import { MathText } from "@/components/learning/math-text";
import { useD } from "@/i18n/domaine-client";
import { finTaupe } from "@/i18n/domaine-taupe";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, Phalenes, Pion, Signal, Veilleur, cover } from "./art";
import { Conseils } from "./conseils";
import { cap, dec } from "./mots";

const SINCE = "p2-domaine-depuis", HUB = "/univers/domaine";
/** La fin : la grille s'ouvre sur le matin, ou la lanterne raccompagne tout le monde. Puis ce que la partie laisse. */
export function Finish({ v }: { v: MatchView }) {
  const t = useD(), e = t.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, won = me ? end.mine : end.won, [rest, setRest] = useState(false);
  const before = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = me && now.rank > before.rank, pct = (p: number) => (now.to ? Math.max(0, Math.min(100, ((p - now.from) / (now.to - now.from)) * 100)) : 100);
  const best = end.results.find((r) => r.won) ?? end.results[0], star = me ?? v.seats[best?.seat ?? 0]!, week = v.mode === "l-evasion-ultime" ? (v.world as domaine.UltimeView).week : null;
  const title = won ? e.win : v.seats.length === 1 ? e.loseSolo : e.lose;
  const mates = v.seats.filter((s) => s.i !== star.i).slice(0, 3);
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-14">
      <div className={cn("relative isolate flex min-h-[64vh] flex-col items-center overflow-hidden px-4 pt-9 text-center", won ? "bg-[#ffd9c0]" : "d-sombre bg-[#2b2358] text-[#fff6ea]")}>
        {won ? <><div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[38%] bg-[#a3c6ea]" /><div aria-hidden className="absolute inset-x-0 top-[38%] -z-10 h-[16%] bg-[#c9d5e8]" /><div aria-hidden className="absolute bottom-[5%] left-1/2 -z-10 size-60 -translate-x-1/2 sm:left-[80%] sm:size-72 rounded-full bg-[#ffe9a3]" /><div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[22%] bg-[#5fb89c]" /></>
          : <><div aria-hidden className="d-rayon absolute top-0 left-1/2 -z-10 h-[90%] w-[120vw] max-w-4xl -translate-x-1/2 bg-[#ffe9a3]/16" style={{ clipPath: "polygon(50% 0, 88% 100%, 12% 100%)" }} /><div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[22%] bg-[#1f5a63]" /></>}
        <h1 className={cn("d-tombe !leading-[0.92]", title.length > 10 ? "text-[clamp(2.6rem,13.5vw,8rem)]" : "text-[clamp(3.6rem,17vw,8rem)]")}>{title}</h1>
        <p className="mt-4 max-w-lg text-xl leading-snug font-bold">{(v.mode === "la-taupe" && finTaupe(t.lang, end.reason, v.world as domaine.TaupeView)) || (t.reasons[end.reason] ?? "")}</p>
        {me ? <div className="mt-4"><Phalenes pale={!won} n={end.stars} label={t.book.stars(end.stars)} className="w-16 sm:w-20" /></div> : null}
        <div className="mt-auto flex items-end justify-center gap-2 pt-6">
          {won ? null : <Veilleur className="w-28 sm:w-36" />}{mates.slice(0, 2).map((s) => <Pion key={s.i} look={s.look} className="w-18 sm:w-24" />)}<Pion look={star.look} lamp={won} className="w-32 sm:w-44" />{mates.slice(2).map((s) => <Pion key={s.i} look={s.look} className="w-18 sm:w-24" />)}
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-4">
        {me ? (
          <div className="d-feuille mt-7 px-5 pt-6 pb-6 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 pr-6"><p className="d-titre text-4xl">{t.ranks[now.rank]}</p><p className="text-lg font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</p></div>
            <div className="relative mt-3 h-4 overflow-hidden rounded-full bg-[#f3dcc9]"><span className="absolute inset-y-0 left-0 rounded-full bg-[#ffc857]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 rounded-full bg-[#ef5b4c]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            {up ? <p className="d-tombe d-titre mt-4 inline-block rounded-lg bg-[#ffc857] px-4 py-2 text-2xl">{e.rankUp(t.ranks[now.rank]!)}</p> : now.to ? <p className="mt-2 text-sm font-bold">{t.book.next(now.to - end.merit.points, t.ranks[now.rank + 1]!)}</p> : null}
            {won ? <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3">{[{ svg: cle(v.mode), name: t.book.item[v.mode] }, ...(week === null ? [] : [{ svg: sceau(week), name: t.book.item[`saison-${week}`] }])].map((x) => <li key={x.name} className="flex items-center gap-3 font-bold"><Art svg={x.svg} className="w-16" />{x.name}</li>)}</ul> : <p className="mt-3 leading-snug">{e.loseNote}</p>}
          </div>
        ) : null}
        {rest ? <p className="d-feuille mt-6 px-5 py-4 pr-10 font-bold [--fond:#d9f0e6] [--flanc:#a8d8c6] [--pli:#bfe3d5]">{e.rest}</p> : null}
        <div className="mt-8 flex flex-wrap gap-5"><Link href={`${HUB}/${v.mode}`} className="d-cle grand" data-suite>{e.again}</Link><Link href={HUB} className="d-cle prune">{e.other}</Link></div>
        <h2 className="mt-11 text-3xl">{e.trace}</h2><div className="mt-3 grid gap-5 sm:grid-cols-[12rem_1fr] sm:items-center"><Art svg={cover(vignette(v.mode))} className="aspect-4/3 w-full max-w-64 overflow-hidden rounded-lg sm:max-w-none [&>svg]:!h-full" /><Trace v={v} /></div>
        <Conseils v={v} />
        {end.review.length ? <><h2 className="mt-11 text-3xl">{e.review}</h2><ul className="mt-3 space-y-2">{end.review.map((r) => <li key={r.skill} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-[#fffdf8] px-4 py-2.5"><span className="min-w-48 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm text-encre-2">{r.subject}</span></span><span className={cn("font-bold", r.right === r.asked ? "text-kola-600" : "text-piment-700")}>{e.right(r.right, r.asked)}</span>{r.href && r.right < r.asked ? <Link href={r.href} className="d-lien">{e.lesson}</Link> : null}</li>)}</ul></> : null}
        {end.results.length > 1 ? <><h2 className="mt-11 text-3xl">{e.table}</h2><ol className="mt-3 space-y-1.5">{end.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 rounded-lg py-1.5 pr-4 pl-3", s.me ? "bg-[#ffc857]" : "bg-[#fffdf8]")}><span className="d-titre w-7 text-center text-2xl">{r.rank}</span><Pion look={s.look} className="w-9 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${t.play.you})` : ""}</span><span className="tabular-nums">{r.score} {e.points}</span></li>; })}</ol></> : null}
      </div>
    </section>
  );
}


/** Ce que la partie a ouvert, tracé ou laissé : l'état final du décor, propre à chaque mode. */
function Trace({ v }: { v: MatchView }) {
  const t = useD(), m = t.mots, n = (x: number) => dec(t, x), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]?.short ?? "");
  const rows = (xs: (readonly [label: string, value: string, ok?: boolean | null])[]) => <ul className="space-y-1">{xs.map(([label, value, ok]) => <li key={label} className="flex gap-3 leading-snug"><Signal k={ok === false ? "ombre" : ok === null ? "fleche" : "lueur"} className="w-6 shrink-0" /><span><b>{cap(label)}</b>{value ? `${t.colon}${value}` : ""}</span></li>)}</ul>;
  switch (v.mode) {
    case "le-plan-d-evasion": { const w = v.world as domaine.PlanView; return rows(w.zones.map((z, i) => [m.terrasse(i + 1), z.done ? `${m.passage(z.done.by + 1)}, ${z.done.lit ? t.act.plan.lit : t.act.plan.dark}` : "", z.done ? !z.done.seen : null] as const)); }
    case "la-collecte-d-informations": { const w = v.world as domaine.CollecteView; return rows(w.agents.map((x, i) => ({ x, i })).sort((a, b) => b.x.points - a.x.points).slice(0, 6).map(({ x, i }) => [name(i), t.hud.points(n(x.points), w.goal), x.points >= w.goal] as const)); }
    case "le-compte-a-rebours": { const w = v.world as domaine.ReboursView; return rows([[cap(t.hud.out(w.out, w.need)), "", w.out >= w.need], ...w.doors.map((d, i) => [m.porte(i + 1), t.act.rebours.left(Math.max(0, d.left)), d.left > 0] as const)]); }
    case "le-gardien": { const w = v.world as domaine.GardienView; return rows([[t.hud.out(w.out, w.need), "", w.out >= w.need], ...w.agents.flatMap((x, i) => (i === w.guard ? [] : [[name(i), x.out ? m.haie(4, (i % 4) + 1).split(",")[0]! : x.at === null ? "" : m.haie(Math.floor(x.at / 4), (x.at % 4) + 1), x.out] as const]))]); }
    case "les-ressources-limitees": { const w = v.world as domaine.RessourcesDomaineView; return rows([...w.stages.map((x) => [m.obstacles[x.kind]!, `${n(x.done)} / ${n(x.need)}`, x.done >= x.need - 0.01] as const), [cap(t.hud.chest(n(w.chest[0]!), n(w.chest[1]!), n(w.chest[2]!))), "", null] as const]); }
    case "le-plan-secret": { const w = v.world as domaine.SecretView; return rows(w.hatches.map((h, j) => [name(j), h.code.map((x, k) => (x === null ? "?" : k === 0 ? m.signes[x]! : k === 1 ? m.couleurs[x]! : m.tours(x + 1))).join(", "), h.open] as const)); }
    case "la-taupe": { const w = v.world as domaine.TaupeView; return rows([[t.hud.tunnel(n(w.total), n(w.need)), "", w.total >= w.need - 0.01], ...w.agents.flatMap((x, j) => (x.mole ? [j === v.me ? [t.act.taupe.moi, x.shown ? t.act.taupe.moiVu : t.act.taupe.moiLibre, null] as const : [name(j), `${m.taupe}${x.shown ? `, ${t.act.taupe.shown}` : ""}`, null] as const] : [])), ...w.leaks.map((l) => [t.act.taupe.leakAt(l.round, m.galeries[l.post]!, l.who.map(name).join(", ")), "", false] as const)]); }
    case "la-porte-interdite": { const w = v.world as domaine.PorteView; return rows(w.locks.map((l, i) => [m.serrure(i + 1), m.aiguille[l.at]!, l.at === 0] as const)); }
    case "la-carte-incomplete": { const w = v.world as domaine.CarteView; return rows([[t.hud.drawn(w.cells.filter((c) => c.by !== null).length), "", null], ...(w.exit === null ? [] : [[m.issue, m.case(Math.floor(w.exit / w.side), w.exit % w.side), true] as const])]); }
    case "le-sauvetage": { const w = v.world as domaine.SauvetageView; return rows(w.lanes.map((l, i) => [m.couloir(i + 1), "", l.mate === 0] as const)); }
    case "la-double-mission": { const w = v.world as domaine.DoubleView; return rows(w.groups.map((g, i) => [m.groupes[i]!, `${g.at} / ${g.len}`, g.at >= g.len] as const)); }
    case "la-fausse-sortie": { const w = v.world as domaine.SortieView; return rows([...w.doors.flatMap((d, i) => (d.real ? [[t.act.sortie.door(i + 1), m.indices.join(", "), true] as const] : [])), ...w.agents.flatMap((x, i) => (x.out === null ? [] : [[name(i), t.play.round(x.out, w.rounds), true] as const])).slice(0, 8)]); }
    case "la-nuit-de-l-evasion": { const w = v.world as domaine.NuitView, over = v.end!.won; return rows([...w.order.map((p, i) => [m.lieux[p]!, "", over || i < w.at] as const), [t.hud.alert(n(w.alert), w.alertMax), "", null] as const]); }
    case "la-survie-en-foret": { const w = v.world as domaine.ForetView; return rows([[t.hud.day(w.day, w.days), "", v.end!.won], [t.hud.tired(n(w.fatigue), n(w.fatigueMax)), "", w.fatigue < w.fatigueMax], ...[0, 1, 2].map((k) => [m.taches[k]!, n(w.stock[k]!), null] as const)]); }
    case "l-evasion-ultime": { const w = v.world as domaine.UltimeView; return rows([...w.buildings.map((b) => [m.batisses[b.kind]!, `${n(b.done)} / ${n(w.need)}`, b.full] as const), [t.hud.gate, w.gate ? `${n(w.gate.done)} / ${n(w.gate.need)}` : "", v.end!.won] as const]); }
  }
  return null;
}
