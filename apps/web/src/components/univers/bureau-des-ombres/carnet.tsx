"use client";
import { ombres } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { useB } from "@/i18n/bureau-client";
import { time } from "@/i18n/bureau-des-ombres";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Detective, Exhibit, Loot, Suspect, TraitIcon } from "./art";
import { clueText } from "./recit";

/** Le choix en cours. Il peut contenir des notes (visages rayés, suspect regardé) avant d'être complet. */
export type Draft = Record<string, unknown> | null;
type Say = (number | null)[];
const num = (x: unknown): number | null => (typeof x === "number" ? x : null);

/** Point de départ d'une manche : ce que le joueur avait noté reste noté. */
export function fresh(v: MatchView): Draft {
  if (!v.world) return null;
  if (v.mode === "la-liste-des-suspects") { const w = v.world as ombres.ListeView; return { strike: w.struck, ...(w.last ? { close: true } : {}) }; }
  if (v.mode === "le-temoin-mystere") { const w = v.world as ombres.TemoinView; return w.last ? { say: w.dims.map(() => null) } : null; }
  if (v.mode === "l-alibi-parfait") return { who: 0 };
  return null;
}
/** Ce que la scène a touché, ajouté au choix en cours. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (typeof c.toggle === "number") { const s = (old?.strike as number[] | undefined) ?? [], n = c.toggle; return { ...old, strike: s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort((a, b) => a - b) }; }
  if (Array.isArray(c.mark)) { const [r, i] = c.mark as [number, number], w = v.world as ombres.TemoinView, say = [...((old?.say as Say | undefined) ?? w.dims.map(() => null))]; say[r] = say[r] === i ? null : i; return { say }; }
  if (v.mode === "le-criminel-cache" && "piste" in c) return { piste: c.piste, ...((v.world as ombres.CriminelView).mine === "criminel" && old?.piste === c.piste ? { v: old?.v } : {}) };
  if (v.mode === "le-tribunal" && "on" in c) { const jury = (v.world as ombres.TribunalView).mine === "jury", w = (v.world as ombres.TribunalView).pieces[c.on as number]; return { act: jury ? "examiner" : old?.act ?? (w?.w === null ? "etudier" : "plaider"), on: c.on }; }
  if (v.mode === "l-alibi-parfait" && "who" in c) return { who: c.who };
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  switch (v.mode) {
    case "la-liste-des-suspects": return d.close === true || num(d.open) !== null;
    case "le-temoin-mystere": return num(d.ask) !== null || (Array.isArray(d.say) && (d.say as Say).every((x) => x !== null));
    case "le-criminel-cache": return d.pass === true || num(d.vote) !== null || (num(d.piste) !== null && ((v.world as ombres.CriminelView).mine !== "criminel" || num(d.v) !== null));
    case "l-alibi-parfait": return (num(d.open) !== null && num(d.line) !== null) || (num(d.accuse) !== null && num(d.leg) !== null);
    case "le-tribunal": return num(d.verdict) !== null || (typeof d.act === "string" && num(d.on) !== null);
    default: return true;
  }
}

type Opt = { key: string; label: string; note?: string; on: boolean; pick: Draft; off?: boolean; icon?: React.ReactNode; red?: boolean };
function Tabs({ list, set, label, cols = "grid-cols-2" }: { list: Opt[]; set: (d: Draft) => void; label?: string; cols?: string }) {
  return <div role="group" aria-label={label} className={cn("grid gap-1.5", cols)}>{list.map((o) => <button key={o.key} type="button" className="fiche" style={o.red ? { borderLeftColor: "var(--rouge)" } : undefined} disabled={o.off} aria-pressed={o.on} onClick={() => set(o.pick)}>{o.icon}<span className="min-w-0">{o.label}{o.note ? <small>{o.note}</small> : null}</span></button>)}</div>;
}
const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-lg">{children}</h2>;
const Note = ({ children }: { children: React.ReactNode }) => <p className="text-sm leading-snug text-encre-2">{children}</p>;

/** Les indices déjà trouvés, écrits à la main dans le carnet. */
function Clues({ list }: { list: ombres.Clue[] }) {
  const b = useB();
  return <div><H>{b.act.clues}</H>{list.length ? <ul className="mt-1.5 space-y-1">{list.map((c, i) => <li key={i} className="deposition flex items-center gap-2.5 text-[1.02rem] leading-snug"><span className="relative shrink-0"><TraitIcon t={c.t} v={c.v} className="w-7" />{c.k === "pas" ? <svg viewBox="0 0 28 28" className="absolute inset-0" aria-hidden><path d="M3 25 25 3" stroke="var(--rouge)" strokeWidth="3" /></svg> : null}</span>{clueText(b, c)}</li>)}</ul> : <Note>{b.act.noClue}</Note>}</div>;
}
const Describe = ({ t }: { t: readonly number[] }) => { const b = useB(); return <>{t.map((v, k) => b.details[k]![v]).join(", ")}</>; };

export function Carnet({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; /** Faux : on lit ses notes, sans choisir. */ can: boolean }) {
  const b = useB(), a = b.act, lang = useLocale(), brief = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang), sub = (c: string, topic: string) => [brief(c), topic].filter(Boolean).join(", ");
  switch (v.mode) {
    case "la-liste-des-suspects": {
      const w = v.world as ombres.ListeView, strike = (d?.strike as number[] | undefined) ?? w.struck, left = w.suspects.length - strike.length;
      return <>
        <p className="deposition flex items-center gap-2 text-lg leading-snug"><Loot i={w.loot} className="w-9 shrink-0" />{a.stolen(b.loot[w.loot]!)}</p>
        {can ? <><p className="font-bold">{a.struck(strike.length, w.suspects.length)}. {b.play.tap}</p>
          {w.last ? null : <><H>{a.follow}</H><Tabs label={a.follow} set={set} list={w.pistes.map((p, i): Opt => ({ key: `p${i}`, label: b.traits[i]!, note: `${sub(p.subject, p.topic)}. ${a.seen[p.seen]}`, icon: <TraitIcon t={i} v={0} className="w-8 shrink-0" />, on: d?.open === i, pick: { strike, open: i }, off: p.seen >= 2 }))} /></>}
          <Tabs set={set} cols="" list={[{ key: "rendre", label: a.handIn, note: a.handInHint(left), on: d?.close === true, pick: { strike, close: true }, red: true }]} /></> : null}
        <Clues list={w.clues} />
        <details><summary className="lien cursor-pointer">{a.strikeList}</summary><ul className="mt-1 space-y-1">{w.suspects.map((x, i) => <li key={x.who}><label className="fiche"><input type="checkbox" checked={strike.includes(i)} disabled={!can} onChange={() => set(merge(v, { ...d, strike }, { toggle: i }))} /><span className={cn(strike.includes(i) && "line-through decoration-[var(--rouge)] decoration-3")}>{b.names[x.who]}<small><Describe t={x.t} /></small></span></label></li>)}</ul></details>
      </>;
    }
    case "la-guerre-des-detectives": {
      const w = v.world as ombres.GuerreView, mine = w.mine === null ? null : w.sides[w.mine]!, leaks = v.variant === "fuites";
      return <>
        <p className="deposition flex items-center gap-2 text-lg leading-snug"><Loot i={w.loot} className="w-9 shrink-0" />{a.stolen(b.loot[w.loot]!)}</p>
        {can && mine ? <><H>{a.follow}</H><Tabs label={a.follow} set={set} list={w.pistes.map((p, i): Opt => ({ key: `p${i}`, label: b.traits[i]!, note: `${sub(p.subject, p.topic)}. ${a.seen[p.seen]}`, icon: <TraitIcon t={i} v={0} className="w-8 shrink-0" />, on: d?.piste === i, pick: { piste: i }, off: p.seen >= 2 }))} />
          <Tabs set={set} cols="sm:grid-cols-2" list={[{ key: "ecoute", label: a.tap, note: leaks ? a.tapHint2 : a.tapHint, on: d?.tap === true, pick: { tap: true } }, { key: "arrete", label: num(d?.arrest) !== null ? `${a.arrest} ${b.names[w.suspects[d!.arrest as number]!.who]}` : a.arrest, note: mine.warrants ? (num(d?.arrest) !== null ? a.arrestHint(mine.warrants) : a.arrestPick) : a.noWarrant, on: num(d?.arrest) !== null, pick: { arrest: num(d?.arrest) ?? w.suspects.findIndex((_, i) => !mine.wrong.includes(i)) }, off: !mine.warrants, red: true }]} />
          <Mates v={v} show={(c) => { const x = c as { piste?: number; tap?: boolean; arrest?: number }; return x.tap ? a.tap : x.arrest !== undefined ? `${a.arrest} ${b.names[w.suspects[x.arrest]!.who]}` : b.traits[x.piste ?? 0]!; }} /></> : null}
        <Clues list={w.clues} />
        <details><summary className="lien cursor-pointer">{a.strikeList}</summary><ul className="mt-1 space-y-1">{w.suspects.map((x, i) => { const out = mine?.wrong.includes(i); return <li key={x.who}><button type="button" className="fiche w-full" disabled={!can || out || !mine?.warrants} aria-pressed={d?.arrest === i} onClick={() => set({ arrest: i })}><span>{b.names[x.who]}{out ? `, ${a.released}` : ""}<small><Describe t={x.t} /></small></span></button></li>; })}</ul></details>
      </>;
    }
    case "le-criminel-cache": {
      const w = v.world as ombres.CriminelView, boss = w.mine === "criminel", vote = w.phase !== "enquete", piste = num(d?.piste);
      return <>
        {w.mine ? <p className={cn("px-3 py-2 leading-snug", boss ? "bg-[var(--rouge)] text-white" : "bg-[var(--color-ndop-100)]")}><b>{b.roles[w.mine]}.</b> {b.roleSay[w.mine]}</p> : null}
        {can && vote ? <><p className="font-bold">{w.phase === "conseil" ? a.council : a.final}</p><Tabs label={a.vote} set={set} list={[...v.seats.filter((s) => !s.me).map((s): Opt => ({ key: `v${s.i}`, label: s.short, note: `${b.hud.cards}${b.colon}${w.cards.filter((c) => c.by === s.i).length}`, icon: <Detective look={s.look} className="w-9 shrink-0" />, on: d?.vote === s.i, pick: { vote: s.i } })), { key: "rien", label: a.pass, on: d?.pass === true, pick: { pass: true } }]} /></> : null}
        {can && !vote ? <><H>{a.follow}</H><Tabs label={a.follow} set={(x) => set(merge(v, d, x))} list={w.pistes.map((p, i): Opt => ({ key: `p${i}`, label: b.traits[i]!, note: sub(p.subject, p.topic), icon: <TraitIcon t={i} v={0} className="w-8 shrink-0" />, on: piste === i, pick: { piste: i } }))} />
          {boss && piste !== null ? <><H>{a.lie}</H><Tabs label={a.lie} cols="grid-cols-3" set={set} list={[0, 1, 2].map((k): Opt => ({ key: `d${k}`, label: b.details[piste]![k]!, note: w.truth?.[piste] === k ? a.truth : undefined, on: d?.v === k, pick: { piste, v: k }, red: w.truth?.[piste] !== k }))} /></> : null}</> : null}
        <div><H>{a.cards}</H>{w.cards.length ? <ul className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">{[0, 1, 2, 3, 4].flatMap((t) => w.cards.filter((c) => c.t === t)).map((c) => <li key={`${c.round}.${c.by}`} className="deposition flex items-center gap-2 leading-snug"><TraitIcon t={c.t} v={c.v} className="w-6 shrink-0" /><span>{a.card(c.by === v.me ? b.play.you : v.seats[c.by]!.short, b.details[c.t]![c.v]!)}{c.checked === null ? "" : <b className={c.checked ? "text-kola-600" : "text-laterite-600"}>, {c.checked ? a.checkedTrue : a.checkedFalse}</b>}</span></li>)}</ul> : <Note>{b.act.noClue}</Note>}</div>
      </>;
    }
    case "le-tribunal": {
      const w = v.world as ombres.TribunalView, lawyer = w.mine === "accusation" || w.mine === "defense", on = num(d?.on), piece = on === null ? null : w.pieces[on]!, sum = (s: 1 | -1) => w.pieces.reduce((n, p) => n + (p.w !== null && p.w * s > 0 ? Math.abs(p.w) : 0), 0);
      return <>
        <p className="deposition text-xl leading-snug">{b.affairs[w.affair]}</p>
        {w.mine ? <p className="bg-[var(--color-ndop-100)] px-3 py-2 leading-snug"><b>{b.roles[w.mine]}.</b> {b.roleSay[w.mine]}</p> : null}
        {can && w.phase === "verdict" ? <><H>{a.verdict}</H><Tabs set={set} label={a.verdict} list={[0, 1].map((k): Opt => ({ key: `z${k}`, label: b.verdicts[k]!, on: d?.verdict === k, pick: { verdict: k }, red: k === 1 }))} /></> : null}
        {can && w.phase === "audience" ? <>
          {piece ? <div key={on} className="pose flex items-center gap-3 border-l-[5px] border-[var(--rouge)] bg-white px-3 py-2"><Exhibit i={piece.what} className="w-12 shrink-0" /><p className="leading-snug"><b className="deposition text-lg">{b.exhibits[piece.what]}</b><small className="block text-sm">{sub(piece.subject, piece.topic)}{piece.w === null ? "" : `. ${a.weighs(piece.w)}`}</small></p></div> : <Note>{b.play.tap}</Note>}
          {lawyer && on !== null ? <Tabs set={set} list={[{ key: "plaider", label: a.plead, note: a.pleadHint, on: d?.act === "plaider", pick: { act: "plaider", on }, red: true }, { key: "etudier", label: a.study, note: a.studyHint, on: d?.act === "etudier", pick: { act: "etudier", on }, off: piece!.w !== null }]} /> : null}
          <H>{a.pieces}</H><Tabs label={a.pieces} set={(x) => set(merge(v, d, x))} list={w.pieces.flatMap((p, i): Opt[] => (p.by !== null ? [] : [{ key: `q${i}`, label: b.exhibits[p.what]!, note: `${brief(p.subject)}${p.w === null ? "" : `, ${a.weighs(p.w)}`}`, icon: <Exhibit i={p.what} className="w-7 shrink-0" />, on: on === i, pick: { on: i }, off: !lawyer && p.w !== null }]))} /></> : null}
        <div><H>{a.known}</H><p className="font-bold">{a.evidence(sum(1), sum(-1))}</p><ul className="mt-1 space-y-1">{w.pieces.filter((p) => p.w !== null).map((p) => <li key={p.what} className="deposition flex items-center gap-2 leading-snug"><i aria-hidden className="block h-3 w-3 shrink-0" style={{ background: p.w! > 0 ? "var(--rouge)" : "var(--color-kola-500)" }} />{b.exhibits[p.what]}, {a.weighs(p.w!)}{p.by === null ? "" : ` (${p.by === v.me ? b.play.you : v.seats[p.by]!.short})`}</li>)}</ul></div>
      </>;
    }
    case "le-temoin-mystere": {
      const w = v.world as ombres.TemoinView, say = Array.isArray(d?.say) ? (d!.say as Say) : null, name = (dim: number, i: number) => [b.places, b.hours, b.things][dim]![i]!, all = (dim: number, xs: readonly number[]) => xs.map((x) => name(dim, x)).join(", ");
      return <>
        {w.nervous ? <Note>{a.nervous}</Note> : null}
        {can && !w.last ? <><H>{a.ask}</H>{w.dims.map((dim) => <div key={dim}><p className="mb-1 text-sm font-bold text-encre-3">{b.dims[dim]}</p><Tabs label={b.dims[dim]} cols="" set={set} list={w.asks.filter((x) => ombres.ASKS[x.q]!.d === dim).map((x): Opt => { const q = ombres.ASKS[x.q]!, done = w.heard.some((h) => h.q === x.q); return { key: q.code, label: b.asks[q.code]!, note: `${a.yesFor(all(dim, q.yes))}. ${brief(x.subject)}${done ? `, ${a.asked}` : ""}`, on: d?.ask === x.q, pick: { ask: x.q }, off: done && !w.nervous }; })} /></div>)}</> : null}
        {can ? <><H>{a.conclude}</H><Note>{w.dims.length === 3 ? a.concludeHint : a.concludeShort}</Note><div className="space-y-2">{w.dims.map((dim, r) => <label key={dim} className="flex items-center gap-3 font-bold"><span className="w-20 shrink-0">{b.dims[dim]}</span><select className="min-h-11 min-w-0 flex-1 border-2 border-[var(--color-encre)] bg-white px-2" value={say?.[r] ?? ""} onChange={(e) => { const n = [...(say ?? w.dims.map(() => null))]; n[r] = e.target.value === "" ? null : Number(e.target.value); set({ say: n }); }}><option value="">?</option>{[0, 1, 2, 3, 4, 5].map((i) => <option key={i} value={i}>{name(dim, i)}</option>)}</select></label>)}</div></> : null}
        <div><H>{a.heard}</H>{w.heard.length ? <ol className="mt-1 space-y-1">{w.heard.map((h, i) => <li key={i} className="deposition flex items-baseline gap-2 leading-snug"><b className={cn("w-9 shrink-0 text-center font-sans text-sm", h.yes ? "bg-[var(--lampe)]" : "bg-[var(--noir)] text-[var(--pale)]")}>{h.yes ? b.play.yes : b.play.no}</b>{b.asks[ombres.ASKS[h.q]!.code]}</li>)}</ol> : <Note>{b.act.noClue}</Note>}</div>
      </>;
    }
    case "l-alibi-parfait": {
      const w = v.world as ombres.AlibiView, at = num(d?.open) ?? num(d?.accuse) ?? num(d?.who) ?? 0, p = w.people[at]!, real = (l: { at: number; time: number }) => l.time - (w.clock?.at === l.at ? w.clock.late : 0);
      return <>
        {w.clock ? <p className="bg-[var(--rouge)] px-3 py-2 font-bold text-white">{a.mad(b.placesShort[w.clock.at]!)}</p> : null}
        <H>{a.person}</H><Tabs label={a.person} cols="grid-cols-2 sm:grid-cols-3" set={set} list={w.people.map((x, i): Opt => ({ key: `s${i}`, label: b.names[x.who]!, note: `${x.lines.filter(Boolean).length} / ${x.lines.length}`, on: at === i, pick: { who: i } }))} />
        <div key={at} className="pose bg-white px-3 py-3"><p className="flex items-center gap-2 font-bold"><Suspect who={p.who} t={[p.who % 3, (p.who >> 1) % 3, (p.who + 1) % 3, (p.who * 2 + 1) % 3, (p.who >> 2) % 3]} className="w-11" />{b.names[p.who]}<small className="ml-auto text-right font-normal">{sub(p.subject, p.topic)}</small></p>
          <ol className="mt-2">{p.lines.map((l, k) => <li key={k}>
            {l ? <p className="deposition text-lg leading-snug"><b>{time(l.time)}</b> {b.places[l.at]}</p> : can && !w.last ? <button type="button" className="fiche w-full" aria-pressed={d?.open === at && d?.line === k} onClick={() => set({ open: at, line: k })}><span>{a.open(k + 1)}<small>{a.sealed}</small></span></button> : <p className="deposition text-lg text-encre-3">{a.line(k + 1)}, {a.sealed}</p>}
            {k < p.lines.length - 1 ? (() => { const m = p.lines[k + 1], both = l && m, on = d?.accuse === at && d?.leg === k; return <div className="my-1.5 ml-1.5 border-l-[3px] border-[var(--rouge)] py-0.5 pl-3 text-sm leading-snug">{both ? <p>{a.gap(real(m) - real(l), ombres.walk(l.at, m.at))}</p> : <p className="text-encre-3">{a.legUnknown}</p>}{can ? <button type="button" className="fiche mt-1" aria-pressed={on} onClick={() => set({ accuse: at, leg: k })}>{a.accuse}</button> : null}</div>; })() : null}
          </li>)}</ol></div>
        {can ? <Note>{a.accuseHint}</Note> : null}
        <details><summary className="lien cursor-pointer">{a.map}</summary><div className="overflow-x-auto"><table className="mt-1 w-full border-collapse text-center text-sm"><thead><tr><td />{b.placesShort.map((x) => <th key={x} scope="col" className="px-1 pb-1 align-bottom text-xs">{x}</th>)}</tr></thead><tbody>{b.placesShort.map((x, i) => <tr key={x}><th scope="row" className="pr-2 text-right text-xs">{x}</th>{b.placesShort.map((y, j) => <td key={y} className={cn("border border-[var(--color-trait)] py-1.5 tabular-nums", i === j && "bg-[var(--color-ndop-100)]")}>{i === j ? "" : ombres.walk(i, j)}</td>)}</tr>)}</tbody></table></div></details>
      </>;
    }
    default: return null;
  }
}
/** Ce que choisissent les coéquipiers, pour ne pas suivre deux fois la même piste. */
function Mates({ v, show }: { v: MatchView; show: (c: unknown) => string }) { return v.picks.length ? <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{v.picks.map((p) => <li key={p.seat} className="flex items-center gap-1.5"><Detective look={v.seats[p.seat]!.look} team={v.seats[p.seat]!.team} className="w-7" /><span><b>{v.seats[p.seat]!.short}</b> {show(p.choice)}</span></li>)}</ul> : null; }
