"use client";
import type { CinqView, ContratView, DernierView, GenieView, LigueView, RevancheView } from "@p2/pedagogy/client";
import { crest, shapeSvg } from "@p2/game/src/selection/objets-2";
import { useLocale } from "@/i18n/client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art, Bust, COLORS } from "./art";
import { Detail, Rows, type Draft, type Opt } from "./rows";
import { useS } from "./text";

const HOUSES = ["harmattan", "monolithe", "maree", "foudre"] as const;
/** Une mise de départ raisonnable : ce qui reste, partagé entre les ventes à venir. */
const stake = (w: ContratView) => Math.min(w.purse, Math.max(1, Math.round(w.purse / Math.max(1, w.sales - w.round + 1))));

export function mergeLast(v: MatchView, old: Draft, c: Record<string, unknown>): Draft {
  if (v.mode === "contrat-des-academies" && "lot" in c) return { mise: stake(v.world as ContratView), ...old, lot: c.lot };
  if (v.mode === "revanche") return { act: "place", ...old, notion: c.notion };
  return c;
}
export function readyLast(v: MatchView, d: NonNullable<Draft>): boolean {
  if (v.mode === "contrat-des-academies") return typeof d.joue === "number" || typeof d.lot === "number";
  if (v.mode === "revanche") return typeof d.notion === "number";
  return Object.keys(d).length > 0;
}
export function forcedLast(v: MatchView): Draft {
  if (v.mode === "contrat-des-academies" && (v.world as ContratView).phase === "vente") return { mise: stake(v.world as ContratView) };
  if (v.mode === "revanche") return { act: "place" };
  return null;
}

type Place = { topic: string; subject: string };
export function LastChoices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useS(), lang = useLocale(), a = t.act, subject = (code: string) => v.subjects[code] ?? code, full = (p: Place) => [subject(p.subject), p.topic].filter(Boolean).join(", "), brief = (code: string) => shortSubject(code, subject(code), lang), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short), on = (k: string, x: unknown) => d?.[k] === x;
  const part = (title: string, children: React.ReactNode) => <div className="space-y-2"><p className="font-bold">{title}</p>{children}</div>, now = (p: Place) => <p className="font-bold text-laterite-600">{full(p)}</p>, act = (k: string, label: string, note: string, more: object = {}): Opt => ({ key: k, label, note, on: on("act", k), choice: { ...more, act: k } });
  switch (v.mode) {
    case "ligue-des-academies": {
      const w = v.world as LigueView;
      if (w.phase === "choix") return <><Rows wide label={t.play.list} set={set} list={HOUSES.map((h, i) => ({ key: h, label: a.joinHouse(t.words[h]!), note: `${t.houses[h]![1]}, ${brief(w.house[i]!.subject)}. ${t.houses[h]![2]}`, on: on("academie", i), choice: { academie: i }, mark: <Art svg={crest(i)} className="w-10 shrink-0" /> }))} /><p className="text-sm text-encre-2">{a.full}</p></>;
      const k = w.club ?? 0, h = HOUSES[k]!, mine = w.clubs[k]!;
      return <><div className="flex items-center gap-3"><Art svg={crest(k)} className="w-11 shrink-0" /><p className="leading-snug"><b className="large text-xl">{t.words[h]}</b><span className="block text-[0.95rem]">{t.houses[h]![0]}</span></p></div>
        <Rows wide label={t.play.list} set={set} list={[act("but", `${a.score}${t.colon}${brief(w.attaque.subject)}`, a.scoreHint), act("garde", `${a.cover}${t.colon}${brief(w.garde.subject)}`, a.coverHint), act("style", `${t.houses[h]![1]}${t.colon}${brief(w.house[k]!.subject)}`, `${t.houses[h]![2]}${h === "maree" && mine.series ? ` ${t.hud.streak(mine.series)}` : ""}`)]} /></>;
    }
    case "contrat-des-academies": {
      const w = v.world as ContratView;
      if (w.phase === "match") return <><p className="font-bold">{a.facingClub(name(w.foe ?? 0))}</p><Rows label={a.field} set={set} list={w.team.map((r, k) => ({ r, k })).filter(({ r }) => !r.used).map(({ r, k }) => ({ key: String(k), label: `${brief(r.subject)}, ${a.force(r.force)}`, note: r.topic, on: on("joue", k), choice: { joue: k } }))} /><p className="text-sm text-encre-2">{a.rested}</p></>;
      const mise = Math.min(w.purse, typeof d?.mise === "number" ? d.mise : 0), bid = (n: number) => set({ ...d, mise: Math.max(0, Math.min(w.purse, n)) }), knob = "flex size-12 shrink-0 items-center justify-center rounded-full bg-white text-2xl font-bold shadow-[inset_0_0_0_2px_var(--color-trait)] disabled:opacity-40";
      return <><Rows label={a.bidOn} set={set} list={w.lots.map((r, k) => ({ key: String(k), label: `${brief(r.subject)}, ${a.force(r.force)}`, note: r.topic, on: on("lot", k), choice: { ...d, mise, lot: k } }))} />
        {w.purse ? part(a.bid(mise, w.purse), <><div className="flex items-center gap-3"><button type="button" className={knob} disabled={mise <= 0} onClick={() => bid(mise - 1)} aria-label="−1">−</button><input type="range" min={0} max={w.purse} value={mise} onChange={(e) => bid(Number(e.target.value))} aria-label={a.bidOn} aria-valuetext={a.bid(mise, w.purse)} className="h-12 w-0 min-w-0 flex-1 accent-[var(--color-laterite-600)]" /><button type="button" className={knob} disabled={mise >= w.purse} onClick={() => bid(mise + 1)} aria-label="+1">+</button></div><p className="text-[0.95rem] leading-snug">{a.bidHint}</p></>) : <p className="leading-snug">{a.broke}</p>}</>;
    }
    case "match-des-5-meilleurs": {
      const w = v.world as CinqView;
      if (w.phase === "course") return <>{now(w.topics[0]!)}<Rows three label={t.play.list} set={set} list={a.paces.map(([l, note], i) => ({ key: l, label: l, note, on: on("allure", i + 1), choice: { allure: i + 1 } }))} /><p className="text-[0.95rem] leading-snug">{a.cutAt(w.cut)}</p></>;
      const side = w.top ? 0 : 1, note = (i: number) => { const n = v.picks.filter((p) => p.seat !== v.me && (p.choice as { couloir?: number } | null)?.couloir === i).length; return [w.topics[i]!.topic, w.last[i] === null || w.last[i] === undefined ? "" : w.last[i] === side ? a.laneOurs : a.laneTheirs, n ? a.crew(n) : ""].filter(Boolean).join(", "); };
      return <><p className="font-bold">{w.top ? a.sideTop(w.elite.length) : a.sideRest}</p><Rows wide label={a.lane} set={set} list={w.topics.map((p, i) => ({ key: String(i), label: `${a.corner[i]}${t.colon}${brief(p.subject)}`, note: note(i), on: on("couloir", i), choice: { couloir: i } }))} /></>;
    }
    case "dernier-ego": {
      const w = v.world as DernierView, [title, hint] = a.heats[w.heat]!, top = <Detail title={title} sub={w.heat === "silence" ? undefined : full(w.topics[0]!)}>{hint}{w.worth > 1 ? ` ${a.double(w.worth)}` : ""}</Detail>;
      if (w.heat === "sprint") return <>{top}<Rows three label={title} set={set} list={a.paces.map(([l, note], i) => ({ key: l, label: l, note, on: on("allure", i + 1), choice: { allure: i + 1 } }))} /></>;
      if (w.heat === "tir") return <>{top}<Rows three label={title} set={set} list={a.targets.map(([l, note], i) => ({ key: l, label: l, note, on: on("cible", i + 1), choice: { cible: i + 1 } }))} /></>;
      if (w.heat === "briques") return <>{top}<Rows three label={title} set={set} list={Array.from({ length: w.bricks }, (_, i) => ({ key: String(i), label: String(i + 1), note: i + 1 > w.bricks * 0.7 ? a.brickHard : undefined, on: on("brique", i + 1), choice: { brique: i + 1 } }))} /></>;
      if (w.heat === "silence") return <>{top}<Rows wide label={title} set={set} list={w.topics.map((p, i) => ({ key: String(i), label: subject(p.subject), note: p.topic, on: on("voie", i), choice: { voie: i } }))} /></>;
      return <>{top}<Rows label={title} set={set} list={w.rivals.map((i) => ({ key: String(i), label: name(i), note: t.hud.crowns(w.players[i]!.crowns), on: on("sur", i), choice: { sur: i }, mark: <Bust look={v.seats[i]!.look} team={1} className="w-9 shrink-0" /> }))} /></>;
    }
    case "defi-du-genie": {
      const w = v.world as GenieView, f = typeof d?.face === "number" ? w.faces[d.face] : null;
      return <>{now(w)}<Rows wide label={a.ask} set={set} list={[{ key: "question", label: a.ask, note: w.tries ? a.askHint(w.blow, w.tries) : a.spent, on: on("question", true), choice: { question: true }, off: !w.tries }]} />
        {part(a.faces, <><Rows label={a.faces} set={set} list={w.faces.map((x, i) => ({ key: x.shape, label: t.shapes[x.shape]!, note: x.open ? a.crackState(x.crack, w.depth) : a.smooth, on: on("face", i), choice: { face: i }, off: !x.open, mark: <Art svg={shapeSvg(x.shape, on("face", i) ? COLORS.citron : COLORS.terre)} className="w-8 shrink-0" /> }))} /><p className="text-[0.95rem] leading-snug">{f && f.crack >= w.depth ? a.chip : a.facesHint}</p></>)}</>;
    }
    case "revanche": {
      const w = v.world as RevancheView, n = typeof d?.notion === "number" ? d.notion : null, how = d?.act === "force" ? "force" : "place", twice = w.open.some((o) => o.double);
      return <><Rows wide label={a.notion} set={set} list={w.open.map(({ at, double }) => ({ key: String(at), label: subject(w.notions[at]!.subject), note: [w.notions[at]!.topic, double ? a.twice : ""].filter(Boolean).join(", "), on: n === at, choice: { act: how, notion: at } }))} />
        <Rows label={t.play.list} set={set} list={[act("place", a.placed, a.placedHint, n === null ? {} : { notion: n }), act("force", a.forcedShot, a.forcedHint, n === null ? {} : { notion: n })]} />
        {w.leg === 2 ? <p className="text-[0.95rem] leading-snug">{twice ? a.backHint : a.backFree}</p> : w.known ? <p className="text-[0.95rem] leading-snug">{a.knownHint(w.known)}</p> : null}</>;
    }
    default: return null;
  }
}
