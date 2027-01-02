"use client";
import { ACTS, FITS, MOVES, TOOLS, type BatailleView, type ElitesView, type ExamenView, type IleView, type ProfesseurView, type SurvivantView, type TraitreView, type TraqueView, type CasiersView } from "@p2/pedagogy/client";
import { thrustSvg, toolSvg } from "@p2/game/src/furtive/decor2";
import { useLocale } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Chips, Detail, type Draft, type Opt } from "./choix";

const num = (x: unknown): x is number => typeof x === "number";
/** Ce que la scène a touché, dans les neuf derniers modes : on garde l'action déjà choisie, on change la cible. */
export function mergeNeuf(v: MatchView, old: Draft, c: Record<string, unknown>): Draft {
  if (v.mode === "la-traque" && "go" in c && old && "net" in old) return { net: c.go };
  if (v.mode === "eleve-traitre" && "at" in c) return old && "watch" in old ? { watch: c.at } : old?.sab ? { at: c.at, sab: true } : { at: c.at };
  return c;
}
export function completeNeuf(v: MatchView, d: NonNullable<Draft>): boolean {
  if (v.mode === "la-traque") return !!d.listen || num(d.go) || num(d.net);
  if (v.mode === "protection-du-professeur") return num(d.at) || num(d.bar) || !!d.tea || !!d.aim || !!d.rest;
  if (v.mode === "eleve-traitre") return !!d.blank || num(d.vote) || num(d.at) || num(d.watch);
  if (v.mode === "examen-impossible") return num(d.part) || num(d.help);
  if (v.mode === "dernier-survivant") return num(d.risk) || num(d.aid);
  if (v.mode === "vol-des-notes") return num(d.note) || num(d.lock) || num(d.write);
  if (v.mode === "bataille-generale") return num(d.at) && typeof d.act === "string";
  return true;
}

/** Le panneau d'ordre des neuf derniers modes. Même règle : tout ce que la scène permet se fait aussi ici, au clavier. */
export function ChoicesNeuf({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useU().f, n = t.neuf, a = n.act, lang = useLocale(), brief = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang), sub = (c: string, title: string) => [v.subjects[c] ?? c, title].filter(Boolean).join(", "), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short), cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const none = <p className="min-h-[4.6rem] leading-snug">{t.play.tap}</p>, me = v.me ?? -1;
  switch (v.mode) {
    case "la-traque": {
      const w = v.world as TraqueView, act = d?.listen ? "listen" : d && "net" in d ? "net" : "go", at = num(d?.net) ? d.net : num(d?.go) ? d.go : null, spot = at === null ? null : w.places[at]!;
      return <>{d?.listen ? <Detail title={a.listen}>{a.listenHint}</Detail> : spot && at !== null ? <Detail title={`${act === "net" ? a.net : a.go}${t.colon}${at === w.at ? a.stay : n.place[at]}`} sub={sub(spot.subject, spot.topic)}>{act === "net" ? a.netHint : a.goHint}</Detail> : none}
        <Chips label={a.what} set={set} list={[{ key: "go", label: a.go, on: act === "go", choice: at === null ? {} : { go: at } }, { key: "net", label: a.net, on: act === "net", choice: at === null ? { net: null } : { net: at } }, { key: "listen", label: a.listen, on: act === "listen", choice: { listen: true } }]} />
        {act === "listen" ? null : <><p className="font-bold">{a.where}</p><Chips label={a.where} set={set} list={w.near.map((p) => ({ key: String(p), label: p === w.at ? cap(a.stay) : cap(n.place[p]!), note: `${brief(w.places[p]!.subject)}${w.zone.includes(p) ? `. ${a.maybe}` : ""}`, on: at === p, choice: act === "net" ? { net: p } : { go: p } }))} /></>}</>;
    }
    case "protection-du-professeur": {
      const w = v.world as ProfesseurView, line = (l: number) => w.foes.filter((f) => f.lane === l), at = num(d?.at) ? d.at : null, bar = num(d?.bar) ? d.bar : null, lane = w.lanes[at ?? bar ?? 0]!, aim = !!w.agents[me]?.aim, idle = !w.foes.length && aim && w.lanes.every((l) => l.bar);
      return <>{at !== null ? <Detail title={`${a.shoot}${t.colon}${n.lane[at]}`} sub={sub(lane.subject, lane.topic)}>{line(at).length ? `${a.foes(line(at).length)}. ${a.steps(Math.min(...line(at).map((f) => f.far)))}` : a.foes(0)}</Detail> : bar !== null ? <Detail title={`${a.bar}${t.colon}${n.lane[bar]}`} sub={sub(lane.subject, lane.topic)}>{a.barHint}</Detail> : d?.tea ? <Detail title={a.tea}>{a.teaHint(w.tea)}</Detail> : d?.aim ? <Detail title={a.ready}>{a.readyHint}</Detail> : d?.rest ? <Detail title={a.rest}>{a.restHint}</Detail> : none}
        <Chips label={a.shoot} set={set} list={w.lanes.map((l, i) => ({ key: `t${i}`, label: cap(n.lane[i]!), note: `${brief(l.subject)}. ${a.foes(line(i).length)}`, on: at === i, choice: { at: i }, off: !line(i).length }))} />
        <Chips label={t.play.list} set={set} list={[...w.lanes.map((l, i): Opt => ({ key: `b${i}`, label: `${a.bar}${t.colon}${n.lane[i]}`, note: l.bar ? a.barred : brief(l.subject), on: bar === i, choice: { bar: i }, off: !!l.bar })), { key: "tea", label: a.tea, on: !!d?.tea, choice: { tea: true }, off: !w.tea || w.hearts >= w.max }, { key: "aim", label: a.ready, on: !!d?.aim, choice: { aim: true }, off: aim }, ...(idle ? [{ key: "rest", label: a.rest, on: !!d?.rest, choice: { rest: true } }] : [])]} /></>;
    }
    case "operation-ile": {
      const w = v.world as IleView, uses = (k: string) => w.legs.filter((l) => l.fits[0] === k).map((l) => n.leg[l.stage]).join(", ");
      if (w.packing) { const k = num(d?.pack) ? TOOLS[d.pack]! : null; return <>{k ? <Detail title={`${a.pack}${t.colon}${n.tool[k]}`}>{uses(k) ? a.packHint(uses(k)) : null}</Detail> : none}<Chips label={a.pack} set={set} list={TOOLS.map((x, i) => ({ key: x, label: cap(n.tool[x]!), note: uses(x) || undefined, icon: toolSvg(x), on: d?.pack === i, choice: { pack: i } }))} /></>; }
      const leg = w.legs[w.at]!, path = num(d?.path) ? leg.topics[d.path]! : null, tool = num(d?.tool) ? TOOLS[d.tool]! : null;
      return <><p className="font-bold">{cap(n.leg[leg.stage]!)}{t.colon}{Math.round((leg.done / leg.need) * 100)} %</p>{path ? <Detail title={a.path} sub={sub(path.subject, path.topic)}>{a.pathHint}</Detail> : tool ? <Detail title={`${a.tool} ${n.tool[tool]}`} sub={sub(leg.topics[TOOLS.indexOf(tool) % 2]!.subject, leg.topics[TOOLS.indexOf(tool) % 2]!.topic)}>{FITS[leg.stage][0] === tool ? a.toolBest : a.toolHalf}</Detail> : d?.forage ? <Detail title={a.forage}>{a.forageHint}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[...leg.topics.map((x, i): Opt => ({ key: `p${i}`, label: `${a.path}${t.colon}${brief(x.subject)}`, on: d?.path === i, choice: { path: i } })), ...[...new Set(w.bag)].map((x): Opt => ({ key: x, label: cap(n.tool[x]!), note: leg.fits.includes(x) ? undefined : a.noUse, icon: toolSvg(x), on: tool === x, choice: { tool: TOOLS.indexOf(x) }, off: !leg.fits.includes(x) })), { key: "forage", label: a.forage, on: !!d?.forage, choice: { forage: true } }]} /></>;
    }
    case "examen-impossible": {
      const w = v.world as ExamenView, k = num(d?.part) ? d.part : null, p = k === null ? null : w.parts[k]!, who = num(d?.help) ? d.help : null, knows = w.agents[me]?.knows;
      return <>{p && k !== null ? <Detail title={`${a.part} ${k + 1}`} sub={sub(p.subject, p.topic)}>{p.cells >= w.cells ? a.reread : knows === k ? a.fillSure : a.fill}</Detail> : who !== null ? <Detail title={`${a.whisper} ${name(who)}`}>{a.whisperHint}</Detail> : none}
        <Chips label={t.play.list} set={set} list={w.parts.map((x, i) => ({ key: `p${i}`, label: `${i + 1}. ${brief(x.subject)}`, note: x.full ? a.full : a.cells(x.cells, w.cells), on: k === i, choice: { part: i }, off: x.full }))} />
        {w.agents.length > 1 ? <Chips label={a.whisper} set={set} list={w.agents.flatMap((x, i): Opt[] => (i === me ? [] : [{ key: `s${i}`, label: `${a.whisper} ${name(i)}`, note: x.boost ? a.boosted : undefined, on: who === i, choice: { help: i }, off: x.boost }]))} /> : null}</>;
    }
    case "eleve-traitre": {
      const w = v.world as TraitreView, mine = w.agents[me], role = <RoleCard v={v} />, free = !!w.traitor && !mine?.caught;
      if (w.vote) return <>{role}{num(d?.vote) ? <Detail title={`${a.vote} ${name(d.vote)}`}>{a.voteHint}</Detail> : d?.blank ? <Detail title={a.blank}>{a.blankHint}</Detail> : <p className="min-h-[4.6rem] leading-snug">{a.voteHint}</p>}
        <Chips label={a.vote} set={set} list={[...w.agents.flatMap((x, i): Opt[] => (i === me ? [] : [{ key: String(i), label: name(i), note: x.caught || x.cleared ? a.judged : undefined, on: d?.vote === i, choice: { vote: i }, off: x.caught || x.cleared }])), { key: "blanc", label: a.blank, on: !!d?.blank, choice: { blank: true } }]} /><Notebook v={v} /></>;
      const act = d && "watch" in d ? "watch" : d?.sab ? "sab" : "lay", at = num(d?.at) ? d.at : num(d?.watch) ? d.watch : null, to = (kind: string, k: number | null): Draft => (kind === "watch" ? { watch: k } : { at: k, ...(kind === "sab" ? { sab: true } : {}) }), shop = at === null ? null : w.shops[at]!;
      return <>{role}{shop && at !== null ? <Detail title={`${act === "watch" ? a.watch : act === "sab" ? a.sab : a.lay}${t.colon}${n.shop[at]}`} sub={sub(shop.subject, shop.topic)}>{act === "watch" ? a.watchHint : act === "sab" ? a.sabHint : a.layHint}</Detail> : none}
        <Chips label={a.what} set={set} list={[{ key: "lay", label: a.lay, on: act === "lay", choice: to("lay", at) }, ...(free ? [{ key: "sab", label: a.sab, on: act === "sab", choice: to("sab", at) }] : []), { key: "watch", label: a.watch, on: act === "watch", choice: to("watch", at) }]} />
        <Chips label={a.shops} set={set} list={w.shops.map((x, i) => ({ key: String(i), label: cap(n.shop[i]!), note: brief(x.subject), on: at === i, choice: to(act, i) }))} /><Notebook v={v} /></>;
    }
    case "dernier-survivant": {
      const w = v.world as SurvivantView, mine = w.agents[me], up = w.agents.flatMap((x, i) => (i !== me && x.out === null ? [i] : [])), ink = num(d?.ink) ? d.ink : null, risk = num(d?.risk) ? d.risk : null;
      if (mine && mine.out !== null) return <>{num(d?.aid) ? <Detail title={`${a.aid} ${name(d.aid)}`}>{a.aidHint}</Detail> : none}<Chips label={a.aid} set={set} list={up.map((i) => ({ key: String(i), label: name(i), on: d?.aid === i, choice: { aid: i } }))} /></>;
      return <><p className="font-bold">{sub(w.subject, w.topic)}</p>{ink !== null ? <Detail title={`${a.ink} ${name(ink)}`}>{a.inkHint}</Detail> : risk !== null ? <Detail title={a.risk[risk]!}>{a.riskHint[risk]}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[0, 1, 2].map((k) => ({ key: String(k), label: a.risk[k]!, note: k === 2 && mine?.coat ? a.hasCape : undefined, on: risk === k && ink === null, choice: { risk: k }, off: k === 2 && !!mine?.coat }))} />
        <details open={ink !== null}><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{a.on}</summary><Chips label={a.on} set={set} list={up.map((i) => ({ key: String(i), label: name(i), note: String(w.agents[i]!.points), on: ink === i, choice: { risk: 2, ink: i } }))} /></details></>;
    }
    case "conseil-des-elites": {
      const w = v.world as ElitesView, m = w.me; if (!m) return null; const c = w.champions[m.at]!, [who, trait] = n.champion[c.code]!, play = d?.play as (typeof MOVES)[number] | undefined;
      return <><div className="border-2 border-encre bg-[#ffe59a] px-3 py-2 leading-snug"><p><b>{who}</b>, {sub(c.subject, c.topic)}</p><p className="text-sm">{trait} <b>{a.stance[m.stance ?? "inconnu"]}</b>{m.set ? <> {a.set}</> : null}</p></div>
        {play ? <Detail title={a.thrust[play]![0]}>{a.thrust[play]![1]}</Detail> : none}
        <Chips label={t.play.list} set={set} list={MOVES.map((x) => ({ key: x, label: a.thrust[x]![0], note: c.code === "miroir" && m.last === x ? a.copied : undefined, icon: x === "force" && play !== x ? thrustSvg(x) : undefined, on: play === x, choice: { play: x } }))} /></>;
    }
    case "vol-des-notes": {
      const w = v.world as CasiersView, mine = w.agents[me], from = num(d?.from) ? d.from : null, prey = from === null ? null : w.agents[from]!.notes.find((x) => x.id === d?.note), own = num(d?.lock) ? mine?.notes.find((x) => x.id === d.lock) : null, wr = num(d?.write) ? w.topics[d.write]! : null, full = !!mine && mine.notes.length >= w.slots, about = (x: { topic: number }) => sub(w.topics[x.topic]!.subject, w.topics[x.topic]!.topic);
      return <>{prey && from !== null ? <Detail title={`${a.steal}${t.colon}${a.worth(prey.value)}`} sub={about(prey)}>{a.stealFrom(name(from))}. {a.stealHint}</Detail> : own ? <Detail title={`${a.lock}${t.colon}${a.worth(own.value)}`} sub={about(own)}>{a.lockHint}</Detail> : wr ? <Detail title={a.write} sub={sub(wr.subject, wr.topic)}>{a.writeHint(8)}</Detail> : none}
        <p className="font-bold">{a.mine}</p><Chips label={a.mine} set={set} list={(mine?.notes ?? []).map((x) => ({ key: `n${x.id}`, label: `${a.lock}${t.colon}${x.value}`, note: x.locked ? a.locked : brief(w.topics[x.topic]!.subject), on: d?.lock === x.id, choice: { lock: x.id }, off: x.locked }))} />
        <p className="font-bold">{full ? a.slots : a.write}</p>{full ? null : <Chips label={a.write} set={set} list={w.topics.map((x, i) => ({ key: `w${i}`, label: brief(x.subject), on: d?.write === i, choice: { write: i } }))} />}
        <details><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{a.theirs}</summary><div className="space-y-2">{w.rivals.map((i) => { const shut = w.poorest.includes(i) ? a.poor : w.last === i ? a.again : null; return <div key={i}><p className="text-sm font-bold">{name(i)}{shut ? `, ${shut.toLowerCase()}` : ""}</p>{shut ? null : <Chips label={a.stealFrom(name(i))} set={set} list={w.agents[i]!.notes.map((x) => ({ key: String(x.id), label: x.value === null ? "?" : String(x.value), note: brief(w.topics[x.topic]!.subject), on: d?.note === x.id, choice: { from: i, note: x.id } }))} />}</div>; })}</div></details></>;
    }
    case "bataille-generale": {
      const w = v.world as BatailleView, at = num(d?.at) ? d.at : null, act = (d?.act as (typeof ACTS)[number] | undefined) ?? "pousser", words = { pousser: a.push, tenir: a.hold, rallier: a.call }, sign = w.team ? 1 : -1, f = at === null ? null : w.fronts[at]!, state = (x: BatailleView["fronts"][number]) => { const l = (x.line ?? x.stale ?? 0) * sign; return x.line === null ? a.stale(x.age) : l === 3 ? a.taken : l === -3 ? a.lost : a.line(l); };
      return <>{f && at !== null ? <Detail title={`${words[act]![0]}${t.colon}${n.floor[at]}`} sub={sub(f.subject, f.topic)}>{words[act]![1]} {state(f)}.</Detail> : none}
        <Chips label={a.order} set={set} list={ACTS.map((x) => ({ key: x, label: words[x]![0]!, on: !!d && act === x, choice: { ...(at === null ? {} : { at }), act: x } }))} />
        <Chips label={t.play.list} set={set} list={[4, 3, 2, 1, 0].map((i) => ({ key: String(i), label: cap(n.floor[i]!), note: `${brief(w.fronts[i]!.subject)}. ${state(w.fronts[i]!)}`, on: at === i, choice: { at: i, act } }))} /></>;
    }
    default: return null;
  }
}

/** Élève Traître : son propre rôle, lu par soi seul. */
export function RoleCard({ v }: { v: MatchView }) {
  const n = useU().f.neuf.act, w = v.world as TraitreView, me = v.me === null ? null : w.agents[v.me];
  if (!me) return null; const caught = me.caught;
  return <div className="border-2 border-encre bg-[#ffe59a] px-3 py-2 leading-snug font-bold">{caught ? n.role.caught : w.traitor ? n.role.traitor : n.role.loyal}{!caught && w.mates.length ? ` ${n.mate(w.mates.map((i) => v.seats[i]!.short).join(", "))}` : ""}</div>;
}
/** Le carnet : qui était dans quel atelier, et ce qui y a été posé ou abîmé. C'est toute l'enquête. */
export function Notebook({ v, open }: { v: MatchView; open?: boolean }) {
  const t = useU().f, n = t.neuf, w = v.world as TraitreView;
  if (!w.pages.length) return null;
  return <details open={open ?? w.vote}><summary className="min-h-11 cursor-pointer py-2 font-bold underline decoration-2 underline-offset-4">{n.act.book}</summary><ul className="space-y-2">{[...w.pages].reverse().map((p) => <li key={p.round} className="border-2 border-encre bg-white px-3 py-1.5 text-sm leading-snug"><b>{n.act.page(p.round)}</b>{p.shops.map((x, k) => <p key={k}><span className={x.broken ? "font-bold text-[#a92412]" : ""}>{n.ev.atelier(n.shop[k]!, x.placed, x.broken)}</span>. {x.who.length ? x.who.map((i) => (i === v.me ? t.play.you : v.seats[i]!.short)).join(", ") : n.act.nobody}</p>)}</li>)}</ul></details>;
}
