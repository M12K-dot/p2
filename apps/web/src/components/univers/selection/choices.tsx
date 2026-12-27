"use client";
import type { ReactNode } from "react";
import type { CentView, ClassementView, DeuxView, EgosView, PremiereView, Shot, TroisView } from "@p2/pedagogy/client";
import { SIDE, WALL, reach } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Bust, COLORS } from "./art";
import { useS } from "./text";

export type Draft = Record<string, unknown> | null;
/** Ce que la scène a touché, complété par ce qui était déjà choisi. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (v.mode === "selection-des-100") return { tir: 1, ...old, ...c };
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  if (v.mode === "selection-des-100") return typeof d.at === "number" && typeof d.tir === "number";
  if (v.mode === "duel-des-egos") return "forte" in d || "dernier" in d || (typeof d.impose === "number" && typeof d.mise === "number");
  return Object.keys(d).length > 0;
}
/** Ce qui est déjà réglé en arrivant : un choix imposé, ou un point de départ à ajuster. */
export function forced(v: MatchView): Draft {
  if (!v.world || v.step !== "choose") return null;
  if (v.mode === "selection-des-100") { const w = (v.world as CentView).wall; return w ? { at: aimed(w), tir: 1 } : null; }
  if (v.mode === "duel-des-egos") { const w = v.world as EgosView; if (w.phase === "dernier") return { dernier: true }; if (w.phase === "echange") { const k = w.hand.findIndex((c) => c.uses > 0); return { impose: Math.max(0, k), mise: 1 }; } }
  return null;
}
/** Une visée de départ sensée : au milieu de ce qui tient encore. */
function aimed(w: string): number { const up = Array.from({ length: WALL }, (_, i) => i).filter((i) => w[i] !== "0"); if (!up.length) return 44; const mx = up.reduce((n, i) => n + (i % SIDE), 0) / up.length, my = up.reduce((n, i) => n + Math.floor(i / SIDE), 0) / up.length; return up.sort((a, b) => Math.hypot((a % SIDE) - mx, Math.floor(a / SIDE) - my) - Math.hypot((b % SIDE) - mx, Math.floor(b / SIDE) - my))[0]!; }

type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; mark?: ReactNode };
function Rows({ list, set, label, wide, three }: { list: Opt[]; set: (d: Draft) => void; label?: string; wide?: boolean; three?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-2", wide ? "grid-cols-1" : three ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]")}>
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className={cn("flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-1.5 text-left leading-tight font-bold", o.on ? "bg-encre text-craie-jaune" : "bg-white shadow-[inset_0_0_0_2px_var(--color-trait)]", o.off && "opacity-40")}>{o.mark}<span className="min-w-0">{o.label}{o.note ? <span className={cn("block text-[0.82rem] leading-snug font-normal", o.on ? "text-craie-blanche" : "text-encre-2")}>{o.note}</span> : null}</span></button>)}
    </div>
  );
}
const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <div key={title} className="entre min-h-[4.4rem]"><p className="large text-2xl">{title}</p>{sub ? <p className="font-bold text-laterite-600">{sub}</p> : null}{children ? <p className="mt-0.5 text-[0.95rem] leading-snug">{children}</p> : null}</div>;

/** Le panneau de jeu : ce que le joueur a touché dans la scène, ses autres gestes, et la même chose au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useS(), lang = useLocale(), a = t.act, brief = (code: string) => shortSubject(code, v.subjects[code] ?? code, lang), sub = (code: string, title: string) => [v.subjects[code] ?? code, title].filter(Boolean).join(", "), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short);
  const none = <p className="min-h-[4.4rem] leading-snug">{t.play.tap}</p>, face = (i: number) => <Bust look={v.seats[i]!.look} team={v.teams ? v.seats[i]!.team : 1} className="w-9 shrink-0" />;
  switch (v.mode) {
    case "premiere-selection": {
      const w = v.world as PremiereView, on = typeof d?.on === "number" ? d.on : null, act = d?.act as string | undefined;
      if (w.targets.length) return <>{on === null ? <Detail title={a.holding}>{t.play.tap}</Detail> : <Detail title={a.aim(name(on))} sub={sub(w.players[on]!.subject, w.players[on]!.topic)}>{a.aimHint}</Detail>}
        <Rows label={t.play.list} set={set} list={w.targets.map((i) => ({ key: String(i), label: name(i), note: brief(w.players[i]!.subject), on: on === i, choice: { on: i }, mark: face(i) }))} /></>;
      return <Rows wide label={t.play.list} set={set} list={(["parer", "loin", "provoquer"] as const).map((k) => ({ key: k, label: a.stance[k]![0], note: a.stance[k]![1], on: act === k, choice: { act: k } }))} />;
    }
    case "selection-des-100": {
      const w = v.world as CentView, at = typeof d?.at === "number" ? d.at : 44, tir = (typeof d?.tir === "number" ? d.tir : 1) as Shot, n = (k: Shot) => (w.wall ? reach(at, k, w.hot).filter((c) => w.wall![c] !== "0").length : 0), x = at % SIDE, y = Math.floor(at / SIDE);
      const step = (dx: number, dy: number) => set({ at: Math.min(SIDE - 1, Math.max(0, y + dy)) * SIDE + Math.min(SIDE - 1, Math.max(0, x + dx)), tir });
      const arrow = (label: string, dx: number, dy: number, r: number) => <button type="button" aria-label={label} onClick={() => step(dx, dy)} className="grid size-11 place-items-center rounded-full bg-white shadow-[inset_0_0_0_2px_var(--color-trait)]"><svg viewBox="0 0 20 20" className="size-5" style={{ transform: `rotate(${r}deg)` }} aria-hidden><path d="M10 3 18 16H2Z" fill={COLORS.terre} /></svg></button>;
      return <><div className="flex items-start gap-3"><div className="min-w-0 flex-1" aria-live="polite"><Detail title={a.falls(n(tir))}>{w.hot ? a.hot : t.play.tap}</Detail></div><div role="group" aria-label={a.target} className="flex shrink-0 gap-1">{arrow(a.left, -1, 0, -90)}<span className="flex flex-col gap-1">{arrow(a.up, 0, -1, 0)}{arrow(a.down, 0, 1, 180)}</span>{arrow(a.right, 1, 0, 90)}</div></div>
        <Rows three label={t.play.list} set={set} list={([0, 1, 2] as const).map((k) => ({ key: String(k), label: a.shots[k]![0], note: `${a.shots[k]![1]}, ${a.hits(n(k))}`, on: tir === k, choice: { at, tir: k } }))} /></>;
    }
    case "match-3-contre-3": {
      const w = v.world as TroisView, now = w.topics[w.step]!, mates = v.seats.filter((s) => s.team === w.side), head = <p className="font-bold text-laterite-600">{sub(now.subject, now.topic)}</p>;
      if (w.role === "porteur") return <>{head}{typeof d?.pass === "number" ? <Detail title={a.pass(name(d.pass))}>{a.passHint}</Detail> : d?.shoot ? <Detail title={a.shoot}>{a.shootHint}</Detail> : none}
        <Rows label={t.play.list} set={set} list={[...(w.ready ? [{ key: "tir", label: a.shoot, on: !!d?.shoot, choice: { shoot: true } }] : []), ...mates.filter((s) => s.i !== v.me).map((s) => ({ key: String(s.i), label: a.pass(s.short), note: w.chain.includes(s.i) ? a.touched : undefined, on: d?.pass === s.i, choice: { pass: s.i }, mark: face(s.i) }))]} /></>;
      if (w.role === "appui") return <>{head}<Rows wide label={t.play.list} set={set} list={[{ key: "appel", label: a.call, note: a.callHint, on: d?.act === "appel", choice: { act: "appel" } }, { key: "course", label: a.run, note: a.runHint, on: d?.act === "course", choice: { act: "course" } }]} /></>;
      return <>{head}{typeof d?.mark === "number" ? <Detail title={a.mark(name(d.mark))}>{a.markHint}</Detail> : d?.guard ? <Detail title={a.guard}>{a.guardHint}</Detail> : none}
        <Rows label={t.play.list} set={set} list={[...(w.ready ? [{ key: "but", label: a.guard, on: !!d?.guard, choice: { guard: true } }] : []), ...mates.map((s) => ({ key: String(s.i), label: a.mark(s.short), note: w.ball === s.i ? undefined : w.chain.includes(s.i) ? a.touched : undefined, on: d?.mark === s.i, choice: { mark: s.i }, mark: face(s.i) })), ...(w.ready ? [] : [{ key: "but", label: a.guard, on: !!d?.guard, choice: { guard: true } }])]} /></>;
    }
    case "duel-2-contre-2": {
      const w = v.world as DeuxView;
      if (w.offers.length) return <>{typeof d?.recrue === "number" ? <Detail title={a.recruit(name(d.recrue))}>{a.recruitHint}</Detail> : <Detail title={t.words.recruit!}>{a.recruitHint}</Detail>}
        <Rows label={t.play.list} set={set} list={w.offers.map((i) => ({ key: String(i), label: name(i), note: w.players[i]!.points < 0 ? undefined : a.points(w.players[i]!.points), on: d?.recrue === i, choice: { recrue: i }, mark: face(i) }))} /></>;
      return <><p className="font-bold text-laterite-600">{sub(w.subject, w.topic)}</p>
        <Rows wide label={t.play.list} set={set} list={[{ key: "attaque", label: a.attack, note: a.attackHint, on: d?.act === "attaque", choice: { act: "attaque" } }, { key: "soutien", label: a.support, note: a.supportHint, on: d?.act === "soutien", choice: { act: "soutien" } }]} /></>;
    }
    case "duel-des-egos": {
      const w = v.world as EgosView, k = typeof d?.impose === "number" ? d.impose : null, stake = typeof d?.mise === "number" ? d.mise : 1;
      if (w.phase === "forte") return <><Detail title={a.strong}>{a.strongHint}</Detail><Rows wide label={a.strong} set={set} list={w.offer.map((c, i) => ({ key: String(i), label: v.subjects[c.subject] ?? c.subject, note: c.topic, on: d?.forte === i, choice: { forte: i } }))} /></>;
      const trap = w.trap ? <div className="rounded-xl bg-[var(--terre)] px-4 py-3 text-craie-blanche"><p className="text-sm">{a.facing}</p><p className="large text-xl">{sub(w.trap.subject, w.trap.topic)}</p></div> : null;
      if (w.phase === "dernier") return <>{trap}<Detail title={a.last}>{a.lastHint}</Detail></>;
      return <>{trap}
        <div className="space-y-2"><p className="flex justify-between font-bold"><span>{a.impose}</span><span>{a.nerve(w.nerve)}</span></p>
          <Rows label={a.impose} set={set} list={w.hand.map((c, i) => ({ key: String(i), label: brief(c.subject), note: [c.topic, c.pierced ? a.pierced : c.forte ? a.forte : "", a.uses(c.uses)].filter(Boolean).join(", "), on: k === i, choice: { impose: i, mise: stake }, off: c.uses <= 0 }))} /></div>
        <div className="space-y-2"><p className="font-bold">{a.stake}</p><div role="group" aria-label={a.stake} className="grid grid-cols-3 gap-2">{([1, 2, 3] as const).map((n) => <button key={n} type="button" aria-pressed={stake === n} disabled={n > 1 && n - 1 > w.nerve} onClick={() => set({ impose: k ?? 0, mise: n })} className={cn("min-h-12 rounded-xl px-2 py-1.5 text-center leading-tight disabled:opacity-40", stake === n ? "bg-encre text-craie-jaune" : "bg-white shadow-[inset_0_0_0_2px_var(--color-trait)]")}><span className="large block text-xl">{a.stakes[n - 1]![0]}</span><span className="text-[0.8rem]">{a.stakes[n - 1]![1]}</span></button>)}</div></div>
        {w.rivalHand ? <p className="text-sm"><b>{a.theirs}</b>{t.colon}{w.rivalHand.map((c) => `${brief(c.subject)}${c.uses ? "" : ` (${a.uses(0)})`}`).join(", ")}</p> : null}</>;
    }
    case "classement-des-egos": {
      const w = v.world as ClassementView, at = w.mine ?? 0, to = typeof d?.defi === "number" ? d.defi : null, foe = to === null ? null : w.order[at - to]!, here = w.places[at]!;
      return <>{foe !== null ? <Detail title={a.challenge(name(foe), at - to! + 1)} sub={sub(w.places[at - to!]!.subject, w.places[at - to!]!.topic)}>{a.challengeHint[to! - 1]}</Detail> : d?.garde ? <Detail title={a.hold} sub={sub(here.subject, here.topic)}>{a.holdHint}</Detail> : none}
        <Rows label={t.play.list} set={set} list={[...w.reach.map((k) => ({ key: String(k), label: `${name(w.order[at - k]!)}, ${t.hud.rank(at - k + 1)}`, note: brief(w.places[at - k]!.subject), on: to === k, choice: { defi: k }, mark: face(w.order[at - k]!) })), { key: "garde", label: a.hold, note: brief(here.subject), on: !!d?.garde, choice: { garde: true } }]} />
        {v.me !== null && w.press[v.me] ? <p className="text-sm font-bold">{a.press(w.press[v.me]!)}</p> : null}</>;
    }
    default: return null;
  }
}
