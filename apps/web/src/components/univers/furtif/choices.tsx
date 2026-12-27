"use client";
import type { CampsView, CibleView, ClassesView, DefensesView, InfiltrationView, MissionKind, MissionView } from "@p2/pedagogy/client";
import { FLOOR, MISSIONS } from "@p2/pedagogy/client";
import { shapeSvg } from "@p2/game/src/furtive/decor";
import { useLocale } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art } from "./art";

export type Draft = Record<string, unknown> | null;
/** Ce que la scène a touché, complété par ce qui était déjà choisi. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (v.mode === "les-deux-camps" && "on" in c) return { act: old?.act === "rallier" ? "rallier" : (v.world as CampsView).agents[c.on as number]?.camp === null ? "observer" : "rallier", on: c.on };
  if (v.mode === "la-mission-secrete" && "accuse" in c) return { accuse: c.accuse, ...(old?.of ? { of: old.of } : {}) };
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  if (v.mode === "les-deux-camps" && (d.act === "observer" || d.act === "rallier")) return typeof d.on === "number";
  if (v.mode === "la-mission-secrete" && "accuse" in d) return typeof d.accuse === "number" && !!d.of;
  return true;
}
/** Choix imposé : rien à toucher, il reste à le lancer. */
export function forced(v: MatchView): Draft {
  if (!v.world) return null; // au salon, il n'y a pas encore de décor
  if (v.mode === "les-defenses" && (v.world as DefensesView).core) return { core: true };
  if (v.mode === "les-deux-camps" && (v.world as CampsView).phase === "final") return { act: "peser" };
  const only = v.mode === "classe-contre-classe" ? (v.world as ClassesView).only : null;
  return only ? { act: only } : null;
}

type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: string };
function Chips({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className={cn("inline-flex min-h-11 items-center gap-2 border-2 px-3 py-1 text-left leading-tight font-bold", o.on ? "border-[var(--rouge)] bg-[var(--rouge)] text-[#fff8e8]" : "border-encre bg-white", o.off && "opacity-40")}>{o.icon ? <Art svg={o.icon} className="w-6" /> : null}<span>{o.label}{o.note ? <span className="block text-xs font-normal">{o.note}</span> : null}</span></button>)}
    </div>
  );
}
const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) => <div key={title} className="monte min-h-[4.6rem] border-l-8 border-[var(--rouge)] pl-3"><p className="affiche text-2xl">{title}</p>{sub ? <p className="font-bold">{sub}</p> : null}{children ? <p className="text-sm leading-snug">{children}</p> : null}</div>;

/** Le panneau d'ordre : ce que le joueur a visé dans la scène, ses autres actions, et la même chose au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useU().f, lang = useLocale(), a = t.act, brief = (code: string) => shortSubject(code, v.subjects[code] ?? code, lang), sub = (code: string, title: string) => [v.subjects[code] ?? code, title].filter(Boolean).join(", "), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short);
  const none = <p className="min-h-[4.6rem] leading-snug">{t.play.tap}</p>;
  switch (v.mode) {
    case "la-cible": {
      const w = v.world as CibleView, full = v.me !== null && w.agents[v.me]!.full, at = typeof d?.at === "number" ? w.points[d.at] : null;
      return <>{at ? <Detail title={`${a.aim} ${a.parts[at.part]}`} sub={sub(at.subject, at.topic)}>{at.guarded ? a.guarded : a.powers[at.part]}</Detail> : d?.cover ? <Detail title={a.cover}>{a.coverHint}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[...w.points.map((p, i): Opt => ({ key: p.part, label: `${a.parts[p.part]}`, note: p.broken ? a.broken : p.locked ? a.locked.split(":")[0]!.trim() : brief(p.subject), on: d?.at === i, choice: { at: i }, off: p.broken || p.locked })), { key: "abri", label: a.cover, note: full ? a.full : undefined, on: !!d?.cover, choice: { cover: true }, off: full }]} /></>;
    }
    case "les-defenses": {
      const w = v.world as DefensesView, full = v.me !== null && w.agents[v.me]!.full, at = typeof d?.at === "number" ? w.shields[d.at] : null;
      if (w.core) return <Detail title={a.core}>{a.coreHint}</Detail>;
      return <>{at ? <Detail title={`${a.pierce}${t.colon}${at.shape ? a.shape[at.shape] : a.unseen}`} sub={sub(at.subject, at.topic)}>{at.mine ? a.mine(at.mine) : null}</Detail> : d?.study ? <Detail title={a.study}>{a.studyHint}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[...w.shields.map((s, i): Opt => ({ key: String(i), label: brief(s.subject), note: s.owner !== null ? a.broken : s.shape ? a.shape[s.shape] : a.unseen, icon: s.shape ? shapeSvg(s.shape, d?.at === i ? "#fff8e8" : "#1d1420", d?.at === i ? "#ffc61a" : "#e4361f") : undefined, on: d?.at === i, choice: { at: i }, off: s.owner !== null })), { key: "observer", label: a.study, note: full ? a.full : undefined, on: !!d?.study, choice: { study: true }, off: full }]} /></>;
    }
    case "classe-contre-classe": {
      const w = v.world as ClassesView, act = d?.act as string | undefined;
      return <><p className="font-bold">{sub(w.subject, w.topic)}</p>{act === "attaque" ? <Detail title={a.attack}>{w.only ? a.forced[w.only] : a.attackHint}</Detail> : act === "protege" ? <Detail title={a.protect}>{w.only ? a.forced[w.only] : a.protectHint}</Detail> : none}
        <Chips set={set} list={(["attaque", "protege"] as const).map((x) => ({ key: x, label: x === "attaque" ? a.attack : a.protect, on: act === x, choice: { act: x }, off: !!w.only && w.only !== x }))} /></>;
    }
    case "les-deux-camps": {
      const w = v.world as CampsView, dil = t.dilemmas[w.dilemma]!, act = d?.act as string | undefined;
      if (w.phase === "camp") return <><p className="affiche text-2xl">{dil.q}</p><Chips set={set} list={[0, 1].map((c) => ({ key: String(c), label: c ? dil.b : dil.a, note: t.camps[c], on: d?.camp === c, choice: { camp: c } }))} /></>;
      const mine = w.mine === null ? null : <p className="text-sm">{a.camp}{t.colon}<b>{t.camps[w.mine]}</b>, « {w.mine ? dil.b : dil.a} ».{w.double && w.round === 1 ? <span className="block font-bold text-[#a92412]">{a.double}</span> : null}</p>;
      if (w.phase === "final") return <>{mine}<Detail title={a.final}>{a.finalHint}</Detail></>;
      const known = (i: number) => w.agents[i]!.camp;
      return <>{mine}{act === "observer" ? <Detail title={a.observe} sub={typeof d?.on === "number" ? name(d.on) : a.on}>{a.observeHint}</Detail> : act === "rallier" ? <Detail title={a.rally} sub={typeof d?.on === "number" ? name(d.on) : a.on}>{a.rallyHint}</Detail> : act === "peser" ? <Detail title={a.weigh}>{a.weighHint}</Detail> : none}
        <Chips set={set} list={([["peser", a.weigh], ["observer", a.observe], ["rallier", a.rally]] as const).map(([k, label]) => ({ key: k, label, on: act === k, choice: k === "peser" ? { act: k } : { act: k, ...(typeof d?.on === "number" && (k === "rallier" || known(d.on) === null) ? { on: d.on } : {}) } }))} />
        {act === "observer" || act === "rallier" ? <Chips label={a.on} set={set} list={v.seats.flatMap((s, i): Opt[] => (i === v.me || (act === "observer" && known(i) !== null) ? [] : [{ key: String(i), label: s.short, note: known(i) === null ? undefined : t.camps[known(i)!], on: d?.on === i, choice: { act, on: i } }]))} /> : null}</>;
    }
    case "la-mission-secrete": {
      const w = v.world as MissionView, order = <Orders v={v} />;
      if (w.council) { const on = d && "accuse" in d; return <>{order}{on ? <Detail title={a.accuse} sub={typeof d.accuse === "number" ? name(d.accuse) : a.on}>{a.accuseHint}</Detail> : d?.pass ? <Detail title={a.pass} /> : <p>{a.accuseHint}</p>}
        <Chips label={a.on} set={set} list={v.seats.flatMap((s, i): Opt[] => (i === v.me ? [] : [{ key: String(i), label: s.short, on: d?.accuse === i, choice: { accuse: i, ...(d?.of ? { of: d.of } : {}) } }]))} />
        {on ? <><p className="font-bold">{a.which}</p><Chips label={a.which} set={set} list={MISSIONS.map((k: MissionKind) => ({ key: k, label: t.missions[k]!, on: d.of === k, choice: { ...d, of: k } }))} /></> : null}
        <Chips set={set} list={[{ key: "rien", label: a.pass, on: !!d?.pass, choice: { pass: true } }]} /></>; }
      const to = typeof d?.to === "number" ? d.to : null;
      return <>{order}{to !== null ? <Detail title={to === w.at ? a.stay : `${a.go}${t.colon}${t.rooms[to]}`} sub={sub(w.rooms[to]!.subject, w.rooms[to]!.topic)}>{t.floors[FLOOR[to]!]}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[...(w.at === null ? [] : [w.at]), ...w.exits].map((r) => ({ key: String(r), label: r === w.at ? a.stay : t.rooms[r]!, note: brief(w.rooms[r]!.subject), on: to === r, choice: { to: r } }))} /></>;
    }
    case "infiltration": {
      const w = v.world as InfiltrationView, to = typeof d?.to === "number" ? d.to : null, hot = (r: number) => w.guards.some((g) => g.next === r), door = to === null ? null : w.doors.find((x) => (x.a === w.at && x.b === to) || (x.b === w.at && x.a === to)), side = (r: number) => ({ [-1]: "←", 1: "→", [-w.w]: "↑", [w.w]: "↓" })[r - w.at!] ?? "", chased = w.alert > 0 || w.guards.some((g) => g.at === w.at || g.next === w.at);
      return <>{to !== null ? <Detail title={`${a.step} ${side(to)}`} sub={sub(w.rooms[to]!.subject, w.rooms[to]!.topic)}>{[door?.locked ? a.lockedDoor : "", hot(to) ? a.danger : ""].filter(Boolean).join(" ") || null}</Detail> : d?.hide ? <Detail title={a.hide}>{a.hideHint}</Detail> : typeof d?.decoy === "number" ? <Detail title={a.decoy} sub={a.guard(d.decoy + 1)}>{a.decoyHint(w.decoys)}</Detail> : none}
        <Chips label={t.play.list} set={set} list={[...w.exits.map((r) => ({ key: `s${r}`, label: `${side(r)} ${brief(w.rooms[r]!.subject)}`, note: hot(r) ? a.danger : undefined, on: to === r, choice: { to: r } })), ...(chased ? [{ key: "cache", label: a.hide, on: !!d?.hide, choice: { hide: true } }] : []), ...(w.decoys ? w.guards.flatMap((g, i) => (g.out > 0 ? [] : [{ key: `g${i}`, label: `${a.decoy}, ${a.guard(i + 1).toLowerCase()}`, on: d?.decoy === i, choice: { decoy: i } }])) : [])]} /></>;
    }
    default: return null;
  }
}

/** L'ordre secret du joueur : visible de lui seul. */
export function Orders({ v }: { v: MatchView }) {
  const t = useU().f, w = v.world as MissionView;
  if (!w.missions.length) return null;
  return <div className="space-y-1.5">{w.missions.map((m, i) => <div key={i} className="border-2 border-encre bg-[#ffe59a] px-3 py-2 leading-snug"><p className="flex flex-wrap items-baseline gap-x-2 text-sm"><b>{t.act.mission}{t.colon}{t.missions[m.kind]}</b><span className="machine">{m.done}/{m.need}</span>{m.done >= m.need ? <b className="text-[#0a5748]">{t.act.done}</b> : null}{m.burned ? <b className="text-[#a92412]">{t.act.burned}</b> : null}</p><p>{t.mission[m.kind]!(m.rooms.map((r) => `${t.rooms[r]}${m.marks.includes(r) ? " ✓" : ""}`).join(", "), m.on === null ? "" : v.seats[m.on]!.short)}</p></div>)}</div>;
}
