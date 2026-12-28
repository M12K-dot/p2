"use client";
import type { ReactNode } from "react";
import { GESTES, ROLES, VOIES, raccourci, type EcritView, type EliminatoiresView, type ForetView, type GuetView, type LivraisonView, type ParcheminsView, type PiegesView, type PromotionView, type RelaisView, type StrategieView, type TournoiView, type VoileView } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Tete, echarpeDe } from "./art";

export type Draft = Record<string, unknown> | null;
type Plan = { met: number[]; chef: number | null };
const plan = (d: Draft): Plan => ({ met: Array.isArray(d?.met) ? (d.met as number[]) : [0, 0, 0, 0, 0], chef: typeof d?.chef === "number" ? d.chef : null });
const total = (x: number[]) => x.reduce((a, b) => a + b, 0);
function plant(d: Draft, i: number, n: number, max: number): Draft {
  const p = plan(d), met = p.met.map((x, k) => (k === i ? Math.max(0, x + n) : x)); if (total(met) > max) return d;
  const chef = p.chef !== null && met[p.chef] ? p.chef : met[i] ? i : null; return { met, chef };
}

/** Ce que la scène a touché, complété par ce qui était déjà choisi. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (v.mode === "tournoi-final" && (v.world as TournoiView).phase === "duel") return { ...(old ?? {}), ...c };
  if (v.mode === "test-de-strategie") { const w = v.world as StrategieView; return "plus" in c ? plant(old, c.plus as number, 1, w.flags) : "chef" in c ? (plan(old).met[c.chef as number] ? { ...plan(old), chef: c.chef } : old) : old; }
  if (v.mode === "la-grande-promotion" && "avec" in c) return { voie: "entraide", avec: c.avec };
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  if (v.mode === "tournoi-final" && (v.world as TournoiView).phase === "duel") return typeof d.at === "number" && typeof d.garde === "number";
  if (v.mode === "test-de-strategie") { const p = plan(d); return total(p.met) === (v.world as StrategieView).flags && p.chef !== null; }
  if (v.mode === "la-grande-promotion") return d.voie !== "entraide" || typeof d.avec === "number";
  return true;
}
/** Choix imposé : rien à toucher, il reste à le lancer. */
export function forced(v: MatchView): Draft {
  if (!v.world) return null; // au salon, il n'y a pas encore de décor
  if (v.mode === "examen-ecrit" && (v.world as EcritView).phase === "dixieme") return { dixieme: true };
  if (v.mode === "equipes-de-trois" && (v.world as RelaisView).sync) return { synchro: true };
  return null;
}

type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: ReactNode };
function Jetons({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label?: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="jeton">{o.icon}<span>{o.label}{o.note ? <span className="block text-xs font-normal">{o.note}</span> : null}</span></button>)}
    </div>
  );
}
/** Ce que le choix en cours veut dire. Toujours la même hauteur : le bouton ne saute pas. */
const Fiche = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <div key={title} className="apparait min-h-[5.2rem] border-l-[6px] border-[var(--kaki)] pl-3"><p className="pinceau text-[1.7rem]">{title}</p>{sub ? <p className="font-bold">{sub}</p> : null}{children ? <p className="text-sm leading-snug">{children}</p> : null}</div>;
/** Une seule possibilité, déjà choisie. */
const Seul = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <Fiche title={title} sub={sub}>{children}</Fiche>;

/** Le panneau de choix : ce que le joueur a touché dans la scène, ses autres actions, et la même chose au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useE(), lang = useLocale(), a = t.act, brief = (code: string) => shortSubject(code, v.subjects[code] ?? code, lang), sub = (code: string, title: string) => [v.subjects[code] ?? code, title].filter(Boolean).join(", "), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short), me = v.me ?? 0, team = Math.floor(me / 3), mates = v.seats.filter((s) => Math.floor(s.i / 3) === team && s.i !== me);
  const none = <p className="min-h-[5.2rem] leading-snug">{t.play.tap}</p>, head = (i: number) => <Tete look={v.seats[i]!.look} echarpe={echarpeDe(v, v.seats[i]!)} className="-my-1 w-9 shrink-0" />;
  switch (v.mode) {
    case "examen-ecrit": {
      const w = v.world as EcritView, mine = w.teams[team]!;
      if (w.phase === "dixieme") return <Seul title={a.tenth} sub={sub(w.tenth.subject, w.tenth.topic)}>{a.together}</Seul>;
      if (w.phase === "vote") return <><p className="pinceau text-3xl">{a.vote}</p><p className="font-bold">{sub(w.tenth.subject, w.tenth.topic)}</p><Jetons set={set} list={[{ key: "oui", label: a.yes, note: a.yesHint(mine.points), on: d?.accepte === true, choice: { accepte: true } }, { key: "non", label: a.no, note: a.noHint, on: d?.accepte === false, choice: { accepte: false } }]} /></>;
      const at = typeof d?.q === "number" ? w.sheet[d.q] : null;
      return <>{at ? <Fiche title={sub(at.subject, "")} sub={at.topic}>{at.value === null ? a.hidden : a.worth(at.value)}</Fiche> : typeof d?.souffle === "number" ? <Fiche title={`${a.whisper} ${name(d.souffle)}`}>{a.whisperHint}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={[...w.sheet.map((q, i): Opt => ({ key: `q${i}`, label: brief(q.subject), note: mine.done[i] !== null ? a.taken : q.value === null ? a.hidden : a.worth(q.value), on: d?.q === i, choice: { q: i }, off: mine.done[i] !== null })), ...mates.map((s): Opt => ({ key: `s${s.i}`, label: `${a.whisper} ${s.short}`, on: d?.souffle === s.i, choice: { souffle: s.i }, icon: head(s.i) }))]} /></>;
    }
    case "foret-de-la-mort": {
      const w = v.world as ForetView, from = w.teams[team]!.at, map = w.map.map((c) => ({ ...c, topic: 0, danger: c.danger ?? 0 })), at = typeof d?.to === "number" ? w.map[d.to] : null, dgr = (i: number) => (i === w.goal ? a.tower : w.map[i]!.danger === null ? a.unknownDanger : a.danger(w.map[i]!.danger!));
      return <>{at ? <Fiche title={d!.to === w.goal ? a.tower : sub(at.subject, "")} sub={at.topic}>{[dgr(d!.to as number), at.food ? a.food : "", raccourci(map, from, d!.to as number) ? a.shortcut : ""].filter(Boolean).join(". ")}</Fiche> : d?.cueillir ? <Fiche title={a.pick}>{a.pickHint}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={[...w.exits.map((x): Opt => ({ key: String(x), label: x === w.goal ? a.tower : brief(w.map[x]!.subject), note: raccourci(map, from, x) ? a.shortcut.split(/ ?:/)[0]! : dgr(x), on: d?.to === x, choice: { to: x } })), ...(w.canPick ? [{ key: "fruit", label: a.pick, on: !!d?.cueillir, choice: { cueillir: true } }] : [])]} /></>;
    }
    case "parchemins-sacres": {
      const w = v.world as ParcheminsView, W = w.teams.length, mine = w.teams[team]!, act = d?.voler !== undefined ? "voler" : d?.epier !== undefined ? "epier" : d?.garder ? "garder" : null, on = (d?.voler ?? d?.epier) as number | undefined, label = (k: number) => (k === W ? a.wardens : t.words.team(k + 1)), has = (k: number) => { const h = k === W ? w.wardens : w.teams[k]!.has; return h ? [h.soleil ? `${h.soleil} ${a.sun}` : "", h.lune ? `${h.lune} ${a.moon}` : ""].filter(Boolean).join(", ") || a.nobody : w.teams[k]!.count ? `${w.teams[k]!.count} ?` : a.empty; }, foes = [...w.teams.keys(), W].filter((k) => k !== team && (k === W || w.teams[k]!.order === null)), hidden = on !== undefined && on < W && !w.teams[on]!.has;
      return <>{act === "garder" ? <Fiche title={a.guard} sub={has(team)}>{a.guardHint}</Fiche> : on !== undefined ? <Fiche title={`${act === "epier" ? a.spy : a.steal}${t.colon}${label(on)}`} sub={act === "epier" ? undefined : sub(w.places[on]!.subject, w.places[on]!.topic)}>{act === "epier" ? a.spyHint : on === W ? a.wardensHint : a.stealHint(w.teams[on]!.count)}</Fiche> : mine.climbing ? <p className="min-h-[5.2rem] font-bold">{w.round < 3 ? a.holdLong : a.hold}</p> : none}
        <Jetons label={t.play.list} set={set} list={[...foes.map((k): Opt => ({ key: String(k), label: label(k), note: `${brief(w.places[k]!.subject)}, ${has(k)}`, on: on === k, choice: act === "epier" && k < W && !w.teams[k]!.has ? { epier: k } : { voler: k } })), { key: "garder", label: a.guard, note: has(team), on: act === "garder", choice: { garder: true }, off: !mine.count }]} />
        {hidden ? <Jetons set={set} list={[{ key: "voler", label: a.steal, on: act === "voler", choice: { voler: on } }, { key: "epier", label: a.spy, on: act === "epier", choice: { epier: on } }]} /> : null}</>;
    }
    case "eliminatoires": {
      const w = v.world as EliminatoiresView, g = d?.geste as string | undefined, past = w.foe === null ? [] : w.fighters[w.foe]!.past;
      return <><p className="font-bold">{sub(w.subject, w.topic)}</p>{g ? <Fiche title={a.gestures[g]!}>{a.beats[g]}</Fiche> : none}<Jetons label={t.play.list} set={set} list={GESTES.map((x) => ({ key: x, label: a.gestures[x]!, on: g === x, choice: { geste: x } }))} />
        {w.alone ? <p className="text-sm">{a.master}</p> : past.length ? <p className="text-sm">{a.past}{t.colon}{past.slice(-4).map((x) => a.gestures[x]!.toLowerCase()).join(", ")}</p> : null}</>;
    }
    case "tournoi-final": {
      const w = v.world as TournoiView, field = (i: number) => (w.fields[i]!.subject ? brief(w.fields[i]!.subject) : "?"), full = (i: number) => (w.fields[i]!.subject ? sub(w.fields[i]!.subject, w.fields[i]!.topic) : undefined), rank = w.me ? <p className="text-sm">{a.place(w.me.from, w.me.to)}</p> : null;
      if (w.phase === "prep") return <>{typeof d?.entraine === "number" ? <Fiche title={`${a.train}${t.colon}${field(d.entraine)}`} sub={full(d.entraine)}>{a.trainHint}</Fiche> : d?.observe ? <Fiche title={a.spyFoe}>{a.spyFoeHint}</Fiche> : d?.souffle ? <Fiche title={a.breathe}>{a.breatheHint}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={[...w.fields.map((_, i): Opt => ({ key: String(i), label: field(i), note: a.train, on: d?.entraine === i, choice: { entraine: i } })), { key: "obs", label: a.spyFoe, on: !!d?.observe, choice: { observe: true }, off: w.foe === null }, { key: "souffle", label: a.breathe, on: !!d?.souffle, choice: { souffle: true } }]} />{rank}</>;
      return <>{typeof d?.at === "number" ? <Fiche title={`${a.attack} ${field(d.at)}`} sub={full(d.at)}>{w.me?.trained === d.at ? a.trainHint : a.attackHint}</Fiche> : none}
        <div><p className="mb-1.5 font-bold">{a.attack}</p><Jetons label={a.attack} set={set} list={w.fields.map((_, i) => ({ key: String(i), label: field(i), note: w.me?.trained === i ? a.trained : undefined, on: d?.at === i, choice: { ...(d ?? {}), at: i } }))} /></div>
        <div><p className="mb-1.5 font-bold">{a.guardOn}</p><Jetons label={a.guardOn} set={set} list={w.fields.map((_, i) => ({ key: String(i), label: field(i), on: d?.garde === i, choice: { ...(d ?? {}), garde: i } }))} /></div>
        {w.spied ? <p className="text-sm font-bold">{[w.spied.trained !== null ? a.foeTrained(field(w.spied.trained)) : "", w.spied.lastGuard !== null ? a.foeGuard(field(w.spied.lastGuard)) : ""].filter(Boolean).join(" ")}</p> : null}{w.alone ? <p className="text-sm">{a.master}</p> : rank}</>;
    }
    case "equipes-de-trois": {
      const w = v.world as RelaisView, where = sub(w.subject, w.topic);
      if (w.sync) return <Seul title={a.sync} sub={where}>{a.syncHint}</Seul>;
      if (w.runner === v.me) { const f = d?.foulee as number | undefined; return <><p className="font-bold">{a.youRun} {where}</p>{f ? <Fiche title={`${a.stride}${t.colon}${a.strides[f - 1]!.toLowerCase()}`}>{a.strideHint[f - 1]} {w.eased ? a.eased : ""}</Fiche> : none}<Jetons label={a.stride} set={set} list={[1, 2, 3].map((x) => ({ key: String(x), label: a.strides[x - 1]!, note: `+${x}`, on: f === x, choice: { foulee: x } }))} /></>; }
      return <><p className="font-bold">{w.runner === null ? "" : a.runs(name(w.runner))} {where}</p>{d?.epauler ? <Fiche title={a.shoulder}>{a.shoulderHint}</Fiche> : d?.placer ? <Fiche title={a.settle}>{a.settleHint}</Fiche> : none}<Jetons label={t.play.list} set={set} list={[{ key: "e", label: a.shoulder, on: !!d?.epauler, choice: { epauler: true } }, { key: "p", label: a.settle, note: w.placed ? a.settled : undefined, on: !!d?.placer, choice: { placer: true }, off: w.placed }]} /></>;
    }
    case "champ-des-pieges": {
      const w = v.world as PiegesView, at = typeof d?.pierre === "number" ? w.stones[d.pierre] : null;
      return <>{at ? <Fiche title={sub(at.subject, "")} sub={at.topic}>{at.seen === "sure" ? a.stoneSure : a.stoneNew}</Fiche> : none}<Jetons label={t.play.list} set={set} list={w.exits.map((x) => ({ key: String(x), label: brief(w.stones[x]!.subject), note: w.stones[x]!.seen === "sure" ? a.real : `${a.stone} ${(x % w.width) + 1}`, on: d?.pierre === x, choice: { pierre: x } }))} /></>;
    }
    case "mission-d-infiltration": {
      const w = v.world as GuetView, here = w.at ?? 0, p = d?.pas as number | undefined, pace = [a.creep, a.walk, a.run], where = (x: number) => (w.cells[x]!.bush ? a.bush : w.next.includes(x) ? a.lit : a.dark);
      return <>{p ? <Fiche title={`${pace[Math.abs(p) - 1]}${p < 0 ? `, ${a.back.toLowerCase()}` : ""}`} sub={sub(w.cells[here + p]!.subject, w.cells[here + p]!.topic)}>{a.paceHint[Math.abs(p) - 1]} {where(here + p)}</Fiche> : d?.copier ? <Fiche title={a.copy} sub={sub(w.cells[here]!.subject, w.cells[here]!.topic)}>{a.copyHint}</Fiche> : d?.attendre ? <Fiche title={a.still}>{a.stillHint} {where(here)}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={[...(w.canCopy ? [{ key: "copie", label: a.copy, on: !!d?.copier, choice: { copier: true } }] : []), ...[...w.moves].sort((x, y) => Number(y > 0) - Number(x > 0) || Math.abs(x) - Math.abs(y)).map((x): Opt => ({ key: String(x), label: `${pace[Math.abs(x) - 1]}${x < 0 ? ` (${a.back.toLowerCase()})` : ""}`, note: where(here + x), on: p === x, choice: { pas: x } })), { key: "guet", label: a.still, note: where(here), on: !!d?.attendre, choice: { attendre: true } }]} /></>;
    }
    case "test-de-strategie": {
      const w = v.world as StrategieView, p = plan(d), n = total(p.met);
      return <><p className="pinceau text-2xl">{a.flags(n, w.flags)}</p>
        <ul className="space-y-1.5">{w.hills.map((h, i) => <li key={i} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 border-b-2 border-trait pb-1.5", p.chef === i && "border-[var(--kaki)]")}><span className="min-w-28 flex-1 leading-tight"><b>{a.hill(i + 1)}{t.colon}{h.value === null ? "?" : a.worth(h.value)}</b><span className="block text-sm">{sub(h.subject, h.topic)}</span></span>
          <span className="flex items-center"><button type="button" aria-label={`${a.less}, ${a.hill(i + 1)}`} disabled={!p.met[i]} onClick={() => set(plant(d, i, -1, w.flags))} className="jeton !min-h-11 !px-4">-</button><b className="pinceau w-9 text-center text-2xl" aria-live="polite">{p.met[i]}</b><button type="button" aria-label={`${a.more}, ${a.hill(i + 1)}`} disabled={n >= w.flags} onClick={() => set(plant(d, i, 1, w.flags))} className="jeton !min-h-11 !px-4">+</button></span>
          <button type="button" aria-pressed={p.chef === i} disabled={!p.met[i]} onClick={() => set({ ...p, chef: i })} className="jeton text-sm">{a.chief}</button></li>)}</ul>
        <p className="text-sm">{a.chiefHint}</p>
        <Jetons set={set} list={[{ key: "mieux", label: a.spread, on: false, choice: best(w) }, { key: "vide", label: a.clear, on: false, choice: null, off: !n }]} /></>;
    }
    case "mission-de-livraison": {
      const w = v.world as LivraisonView, at = Math.min(w.steps - 1, w.teams[team]!.at), role = d?.role as string | undefined, land = w.way[Math.min(w.steps - 1, at + (role === "ouvrir" ? 1 : 0))]!;
      return <><p className="font-bold">{a.lands[w.way[at]!.land]}. {a.risk(w.way[at]!.risk)}.</p>{role ? <Fiche title={a.roles[role]!} sub={role === "caler" ? undefined : sub(land.subject, land.topic)}>{a.roleHint[role]}</Fiche> : none}<Jetons label={t.play.list} set={set} list={ROLES.map((x) => ({ key: x, label: a.roles[x]!, on: role === x, choice: { role: x } }))} /></>;
    }
    case "voile-d-illusion": {
      const w = v.world as VoileView, on = (d?.examine ?? d?.designe) as number | undefined, at = on === undefined ? null : w.things[on]!, cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
      return <>{at ? <Fiche title={cap(a.things[at.kind]!)} sub={sub(at.subject, at.topic)}>{d?.designe !== undefined ? a.nameHint : a.lookHint}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={w.things.map((x, i) => ({ key: String(i), label: cap(a.things[x.kind]!), note: x.known === "vraie" ? a.real : x.known === "fausse" ? a.fake : x.doubt ? a.doubt : brief(x.subject), on: on === i, choice: x.known === "fausse" || (d?.designe !== undefined && !x.known) ? { designe: i } : { examine: i }, off: x.known === "vraie" }))} />
        {at && on !== undefined ? <Jetons set={set} list={[{ key: "ex", label: a.look, on: d?.examine !== undefined, choice: { examine: on }, off: !!at.known }, { key: "de", label: a.name, on: d?.designe !== undefined, choice: { designe: on } }]} /> : null}</>;
    }
    case "la-grande-promotion": {
      const w = v.world as PromotionView, way = d?.voie as string | undefined;
      return <><p className="pinceau text-2xl leading-tight">{a.scenes[w.trial - 1]?.[w.scene]}</p><p className="font-bold">{sub(w.subject, w.topic)}</p>{way ? <Fiche title={`${a.ways[way]}${way === "entraide" && typeof d?.avec === "number" ? ` ${name(d.avec)}` : ""}`}>{a.wayHint[way]}</Fiche> : none}
        <Jetons label={t.play.list} set={set} list={VOIES.map((x) => ({ key: x, label: a.ways[x]!, on: way === x, choice: x === "entraide" ? { voie: x, ...(d?.avec === undefined ? {} : { avec: d.avec }) } : { voie: x }, off: x === "entraide" && v.seats.length < 2 }))} />
        {way === "entraide" ? <div><p className="mb-1.5 font-bold">{a.whom}</p><Jetons label={a.whom} set={set} list={v.seats.filter((s) => !s.me).slice(0, 12).map((s) => ({ key: String(s.i), label: s.short, on: d?.avec === s.i, choice: { voie: "entraide", avec: s.i }, icon: head(s.i) }))} /></div> : null}
        <Notes v={v} /></>;
    }
    default: return null;
  }
}
/** Une répartition raisonnable, que l'on retouche ensuite. */
function best(w: StrategieView): Draft {
  const met = w.hills.map(() => 0), at = (i: number) => (w.hills[i]!.value ?? 1.5) / (1 + met[i]! * 0.9); for (let k = 0; k < w.flags; k++) { let b = 0; for (let i = 1; i < met.length; i++) if (at(i) > at(b)) b = i; met[b]!++; }
  return { met, chef: met.indexOf(Math.max(...met)) };
}
/** Les quatre notes des maîtres. */
export function Notes({ v }: { v: MatchView }) {
  const t = useE(), a = t.act, w = v.world as PromotionView, dec = (n: number) => (t.colon.startsWith(":") ? String(n) : String(n).replace(".", ","));
  if (!w.notes) return <p className="text-sm">{v.variant === "jury-muet" ? a.muteNotes : a.noNotes}</p>;
  return <dl className="tablette grid grid-cols-2 gap-x-5 gap-y-2 px-4 py-3">{(["justesse", "audace", "entraide", "rebond"] as const).map((k) => <div key={k}><dt className="flex justify-between text-sm font-bold"><span>{a.notes[k]}</span><span>{dec(w.notes![k])}</span></dt><dd className="mt-0.5 h-2.5 rounded-full border-2 border-encre bg-white"><span className="block h-full rounded-full bg-[var(--kaki)]" style={{ width: `${w.notes![k] * 10}%` }} /></dd></div>)}<div className="col-span-2 flex items-baseline justify-between border-t-2 border-trait pt-1"><dt className="font-bold">{a.mean}</dt><dd className="pinceau text-2xl">{dec(w.mean ?? 0)} / 10</dd></div></dl>;
}
