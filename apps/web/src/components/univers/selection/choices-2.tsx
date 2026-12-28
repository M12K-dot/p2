"use client";
import type { DoubleView, EveilView, PacteView, PuitsView, RoiView, VolView } from "@p2/pedagogy/client";
import { talentSvg } from "@p2/game/src/selection/objets";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art, Bust } from "./art";
import { LastChoices, forcedLast, mergeLast, readyLast } from "./choices-3";
import { Detail, Rows, type Draft, type Opt } from "./rows";
import { useS } from "./text";

/** Certains gestes se composent : la scène en donne une moitié, le panneau l'autre. */
export function mergeMore(v: MatchView, old: Draft, c: Record<string, unknown>): Draft {
  if (v.mode === "roi-contre-tous" && (v.world as RoiView).role === "roi") return { ...old, ...c };
  // toucher une technique la prend, la toucher encore la repose
  if (v.mode === "vol-de-talent") return { act: old?.act ?? c.act, tech: old?.tech === c.tech ? null : c.tech };
  if (v.mode === "double-elimination") return { garde: 1, fort: false, ...old, tir: c.tir };
  return mergeLast(v, old, c);
}
export function readyMore(v: MatchView, d: NonNullable<Draft>): boolean {
  if (v.mode === "roi-contre-tous" && (v.world as RoiView).role === "roi") return typeof d.terrain === "number" && !!d.act;
  if (v.mode === "vol-de-talent") return !!d.act;
  if (v.mode === "double-elimination") return typeof d.tir === "number" && typeof d.garde === "number";
  return readyLast(v, d);
}
export function forcedMore(v: MatchView): Draft {
  if (v.mode === "roi-contre-tous" && (v.world as RoiView).role === "roi") return { act: "garde", terrain: 0 };
  if (v.mode === "double-elimination") return { garde: 1, fort: false };
  return forcedLast(v);
}

type Place = { topic: string; subject: string };
export function MoreChoices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useS(), lang = useLocale(), a = t.act, full = (p: Place) => [v.subjects[p.subject] ?? p.subject, p.topic].filter(Boolean).join(", "), brief = (code: string) => shortSubject(code, v.subjects[code] ?? code, lang), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short);
  const face = (i: number) => <Bust look={v.seats[i]!.look} team={1} className="w-9 shrink-0" />, on = (k: string, x: unknown) => d?.[k] === x, part = (title: string, children: React.ReactNode) => <div className="space-y-2"><p className="font-bold">{title}</p>{children}</div>, now = (p: Place) => <p className="font-bold text-laterite-600">{full(p)}</p>;
  const act = (k: string, label: string, note: string, more: object = {}, off = false): Opt => ({ key: k, label, note, on: on("act", k), choice: { ...more, act: k }, off });
  switch (v.mode) {
    case "roi-contre-tous": {
      const w = v.world as RoiView, e = v.me === null ? 0 : w.players[v.me]!.elan;
      if (w.role === "roi") return <><Detail title={a.king} sub={full(w)} /><Rows wide label={t.play.list} set={set} list={[act("garde", a.keep, a.keepHint, { terrain: d?.terrain ?? 0 }), act("defi", a.defy, a.defyHint, { terrain: d?.terrain ?? 0 })]} />
        {part(a.nextGround, <Rows wide label={a.nextGround} set={set} list={w.offers.map((o, i) => ({ key: String(i), label: v.subjects[o.subject] ?? o.subject, note: o.topic, on: on("terrain", i), choice: { act: d?.act ?? "garde", terrain: i } }))} />)}</>;
      return <>{now(w)}<Rows wide label={t.play.list} set={set} list={[act("assaut", a.storm, w.role === "ligne" ? a.stormHint(1 + e) : a.stormFar), act("elan", a.gather, a.gatherHint)]} /></>;
    }
    case "zone-des-repeches": {
      const w = v.world as PuitsView, r = typeof d?.corde === "number" ? d.corde : null;
      return <><Rows wide label={t.play.list} set={set} list={[act("grimper", `${a.climb}${t.colon}${brief(w.routes[0]!.subject)}`, a.climbHint), act("bondir", `${a.leap}${t.colon}${brief(w.routes[1]!.subject)}`, a.leapHint)]} />
        {w.ropes.length ? part(`${a.ropes}${t.colon}${brief(w.routes[2]!.subject)}`, <>{r === null ? null : <p className="text-[0.95rem] leading-snug"><b>{a.rope(name(r))}</b>{t.colon}{a.ropeHint}</p>}<Rows label={a.ropes} set={set} list={w.ropes.map((i) => ({ key: String(i), label: name(i), note: t.hud.hold(w.players[i]!.at, w.height), on: r === i, choice: { corde: i }, mark: face(i) }))} /></>) : null}</>;
    }
    case "test-d-eveil": {
      const m = (v.world as EveilView).mine; if (!m) return null; const w = v.world as EveilView;
      return <><Rows wide label={t.play.list} set={set} list={m.ways.map((o, i) => ({ key: String(i), label: a.way(i), note: full(o), on: on("act", "monter") && on("voie", i), choice: { act: "monter", voie: i } }))} />
        <p className="text-sm font-bold">{[a.steps(m.awake ? 2 : 1), t.prep.levels[(w.level ?? 1) - 1]!.toLowerCase(), ...(m.bare ? [a.bare] : [])].join(", ")}</p>
        {m.anchors ? <Rows wide label={a.anchor} set={set} list={[act("ancrer", a.anchor, `${full(m.rock)}. ${a.anchorHint}`, {}, m.anchor > 0 || m.at === 0), act("souffler", a.breathe, a.breatheHint(m.rests), {}, m.hearts >= w.hearts || m.rests <= 0)]} /> : null}</>;
    }
    case "vol-de-talent": {
      const w = v.world as VolView, tech = (d?.tech as string | null | undefined) ?? null, pick = (x: string | null) => set({ ...d, tech: x });
      return <><Rows wide label={t.play.list} set={set} list={[act("attaque", `${a.strike}${t.colon}${brief(w.attaque.subject)}`, a.strikeHint, { tech }), act("garde", `${a.block}${t.colon}${brief(w.garde.subject)}`, a.blockHint, { tech })]} />
        {part(a.tech, <><div role="group" aria-label={a.tech} className="flex flex-wrap gap-2">{w.bag.map((x) => <button key={x.id} type="button" disabled={x.used} aria-pressed={tech === x.id} aria-label={t.talents[x.id]![0]} onClick={() => pick(tech === x.id ? null : x.id)} className={cn("flex min-h-12 items-center gap-2 rounded-full py-1 pr-4 pl-1 font-bold", tech === x.id ? "bg-encre text-craie-jaune" : "bg-white shadow-[inset_0_0_0_2px_var(--color-trait)]", x.used && "opacity-45")}><Art svg={talentSvg(x.id, x.used)} className="size-10" />{t.talents[x.id]![0]}</button>)}</div>
          <p className="min-h-6 text-[0.95rem] leading-snug">{tech ? t.talents[tech]![1] : a.noTech}</p></>)}</>;
    }
    case "double-elimination": {
      const w = v.world as DoubleView, g = typeof d?.garde === "number" ? d.garde : 1, fort = d?.fort === true, base = { garde: g, fort, ...(typeof d?.tir === "number" ? { tir: d.tir } : {}) };
      return <>{part(a.shootAt, <Rows three label={a.shootAt} set={set} list={w.corners.map((c, i) => ({ key: String(i), label: brief(c.subject), note: a.corner[i], on: on("tir", i), choice: { ...base, tir: i } }))} />)}
        <Rows wide label={a.power} set={set} list={[{ key: "fort", label: a.power, note: a.powerHint, on: fort, choice: { ...base, fort: !fort } }]} />
        {part(a.keepAt, <Rows three label={a.keepAt} set={set} list={[0, 1, 2].map((i) => ({ key: String(i), label: a.corner[i]!, on: g === i, choice: { ...base, garde: i } }))} />)}</>;
    }
    case "alliance-temporaire": {
      const w = v.world as PacteView, to = typeof d?.avec === "number" ? d.avec : null;
      if (w.phase === "pacte") return <>{to === null ? <p className="min-h-[4.4rem] leading-snug">{t.play.tap}</p> : <Detail title={a.hand(name(to))}>{a.handHint}</Detail>}
        <Rows label={t.play.list} set={set} list={w.hands.map((i) => ({ key: String(i), label: name(i), note: w.players[i]!.betrayals === null ? undefined : a.masks(w.players[i]!.betrayals!), on: to === i, choice: { avec: i }, mark: face(i) }))} /></>;
      const head = <><p className="font-bold">{w.ally === null ? a.alone : a.with(name(w.ally))}{w.pot ? `, ${a.pot(w.pot).toLowerCase()}` : ""}</p>{now(w)}</>;
      if (w.phase === "match") return <>{head}<Rows wide label={t.play.list} set={set} list={[act("sur", a.sure, a.sureHint), act("ose", a.dareIt, a.dareItHint)]} /></>;
      return <>{head}<Rows wide label={t.play.list} set={set} list={[act("fidele", a.faithful, a.faithfulHint), act("trahir", a.betray, a.betrayHint)]} /></>;
    }
    default: return <LastChoices v={v} d={d} set={set} />;
  }
}
