"use client";
import { ombres } from "@p2/pedagogy/client";
import { proofSvg, spotSvg } from "@p2/game/src/bureau-des-ombres/decor2";
import { useLocale } from "@/i18n/client";
import { useB } from "@/i18n/bureau-client";
import { time } from "@/i18n/bureau-des-ombres";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art, Detective, Loot, Suspect, TraitIcon } from "./art";
import type { Memo } from "./choix";
import { Choose, H, Note, Tabs, num, type Draft, type Opt, type Say } from "./notes";
import { block, clueText, optionName, plainLook, said } from "./recit";

const memo = (d: Draft, k: string): unknown => { const m = d?.memo as Memo | undefined; return m?.k === k ? m.v : undefined; };
const affair = (v: MatchView) => `a${(v.world as ombres.DernierView).affair}`;
const struckOf = (v: MatchView, d: Draft) => (memo(d, affair(v)) as number[] | undefined) ?? [];
const gridOf = (w: ombres.ImpossibleView, d: Draft) => (memo(d, "grille") as Say[] | undefined) ?? w.tried.at(-1)?.grid ?? w.options.map(() => w.who.map(() => null));
const whispering = (w: ombres.DernierView) => !!w.me && (!w.me.alive || w.me.done);
const settled = (w: ombres.ImpossibleView) => w.last || w.clues.every((c) => c.link);

export function freshSuite(v: MatchView, old: Draft): Draft {
  switch (v.mode) {
    case "les-informations-confidentielles": { const w = v.world as ombres.ConfidentielView; return w.phase === "solution" ? { solve: w.options.map((o, d) => { const left = o.map((_, k) => k).filter((k) => !out(w, d, k)); return left.length === 1 ? left[0]! : null; }) } : null; }
    case "la-conference-de-presse": return { sort: (v.world as ombres.PresseView).lines.map(() => null) };
    case "le-code-secret": return (v.world as ombres.CodeView).last ? { solve: "" } : null;
    case "le-dernier-detective": return { memo: { k: affair(v), v: struckOf(v, old) } };
    case "le-cas-impossible": { const w = v.world as ombres.ImpossibleView; return { memo: { k: "grille", v: gridOf(w, old) }, ...(settled(w) ? { hand: true } : {}) }; }
    default: return null;
  }
}
export function mergeSuite(v: MatchView, old: Draft, c: Record<string, unknown>): Draft | undefined {
  switch (v.mode) {
    case "les-informations-confidentielles":
      if (Array.isArray(c.mark)) { const [d, k] = c.mark as [number, number], solve = [...((old?.solve as Say | undefined) ?? (v.world as ombres.ConfidentielView).options.map(() => null))]; solve[d] = solve[d] === k ? null : k; return { solve }; }
      if ("row" in c) return num(old?.ask) !== null ? { ask: old!.ask, d: c.row } : { share: c.row };
      if ("mate" in c) return { ask: c.mate, d: old?.d ?? old?.share };
      return c;
    case "le-faux-coupable": { const w = v.world as ombres.FauxView, step = c.step as number; return "step" in c ? (w.notes[step] === null && !w.bare ? { examine: step } : { step }) : c; }
    case "le-dossier-incomplet": return "slot" in c ? { slot: c.slot, page: old?.page } : { slot: old?.slot, page: c.page };
    case "l-infiltre": return "cell" in c ? { ...old, cell: c.cell } : "face" in c ? { ...old, face: c.face } : c;
    case "la-conference-de-presse": return "mic" in c ? { ...old, mic: c.mic } : c;
    case "le-dernier-detective": { if (!("toggle" in c)) return { ...c, memo: old?.memo }; const list = struckOf(v, old), n = c.toggle as number, next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n]; return { ...old, ...(old?.accuse === n ? { accuse: undefined } : {}), memo: { k: affair(v), v: next } }; }
    case "le-cas-impossible": {
      const w = v.world as ombres.ImpossibleView, grid = gridOf(w, old).map((r) => [...r]);
      if (!Array.isArray(c.mark)) return { ...c, memo: old?.memo };
      const [q, p] = c.mark as [number, number], free = w.who.map((_, i) => i).filter((i) => !grid[q]!.some((x, k) => k !== p && x === i)), now = grid[q]![p]!; grid[q]![p] = now === null ? free[0] ?? null : free.find((i) => i > now) ?? null;
      return { ...old, memo: { k: "grille", v: grid } };
    }
    default: return undefined;
  }
}
export function completeSuite(v: MatchView, d: NonNullable<Draft>): boolean | undefined {
  const all = (x: unknown) => Array.isArray(x) && x.every((y) => y !== null);
  switch (v.mode) {
    case "les-informations-confidentielles": { const w = v.world as ombres.ConfidentielView; return w.phase === "solution" ? all(d.solve) : num(d.share) !== null ? canShare(w, d.share as number) : num(d.ask) !== null && num(d.d) !== null; }
    case "le-faux-coupable": return num(d.examine) !== null || (num(d.denounce) !== null && num(d.kind) !== null);
    case "le-dossier-incomplet": return num(d.slot) !== null && num(d.page) !== null;
    case "la-course-aux-preuves": return num(d.go) !== null || d.seal === true;
    case "le-code-secret": return num(d.key) !== null || (typeof d.solve === "string" && d.solve.trim().length > 1);
    case "l-infiltre": { const w = v.world as ombres.InfiltreView; return w.phase === "rapport" ? num(d.cell) !== null && num(d.face) !== null : num(d.consult) !== null || num(d.lure) !== null; }
    case "la-conference-de-presse": return num(d.mic) !== null && all(d.sort);
    case "le-dernier-detective": return num(d.piste) !== null || num(d.accuse) !== null;
    case "le-cas-impossible": return num(d.open) !== null || (d.hand === true && (gridOf(v.world as ombres.ImpossibleView, d)).every(all));
    default: return undefined;
  }
}

const out = (w: ombres.ConfidentielView, d: number, v: number) => w.mine.some((f) => f.d === d && f.v === v) || w.known.some((f) => f.d === d && f.v === v);
const canShare = (w: ombres.ConfidentielView, d: number) => w.mine.some((f) => f.d === d && (w.walls || !f.shared)) || (w.walls && w.known.some((f) => f.d === d));
const Spot = ({ i, className }: { i: number; className?: string }) => <Art svg={spotSvg(i)} className={className} />;
const Proof = ({ i, className }: { i: number; className?: string }) => <Art svg={proofSvg(i)} className={className} />;

export function CarnetSuite({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; can: boolean }) {
  const b = useB(), t = b.suite, a = t.act, lang = useLocale(), brief = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang), sub = (p: { subject: string; topic: string }) => [brief(p.subject), p.topic].filter(Boolean).join(", "), who = (i: number) => (i === v.me ? b.play.you : v.seats[i]!.short), touch = (c: Draft) => set(c && (mergeSuite(v, d, c) ?? c));
  switch (v.mode) {
    case "les-informations-confidentielles": {
      const w = v.world as ombres.ConfidentielView, name = (q: number, k: number) => optionName(b, q, w.options[q]![k]!), solve = (d?.solve as Say | undefined) ?? w.options.map(() => null), ask = num(d?.ask);
      return <>
        {can && w.phase === "solution" ? <><H>{a.solution}</H><Note>{a.solutionHint}</Note><div className="space-y-2">{w.options.map((o, q) => <Choose key={q} label={t.asked[q]!} value={solve[q] ?? null} options={o.map((_, k) => ({ v: k, t: `${name(q, k)}${out(w, q, k) ? " ✕" : ""}` }))} onChange={(k) => { const n = [...solve]; n[q] = k; set({ solve: n }); }} />)}</div></> : null}
        {can && w.phase === "enquete" ? <>
          <H>{a.share}</H><Tabs label={a.share} set={set} list={w.options.map((_, q): Opt => { const n = w.walls ? w.mine.filter((f) => f.d === q).length + w.known.filter((f) => f.d === q).length : w.mine.filter((f) => f.d === q && !f.shared).length; return { key: `s${q}`, label: t.asked[q]!, note: `${sub(w.pistes[q]!)}. ${w.walls ? a.wallHint(n) : a.shareHint(n)}`, on: d?.share === q, pick: { share: q }, off: !canShare(w, q) }; })} />
          <H>{a.ask}</H><Tabs label={a.ask} set={touch} list={v.seats.filter((s) => !s.me).map((s): Opt => ({ key: `m${s.i}`, label: s.short, note: a.sealed(w.agents[s.i]!.sealed), icon: <Detective look={s.look} className="w-9 shrink-0" />, on: ask === s.i, pick: { mate: s.i } }))} />
          {ask !== null ? <><H>{a.askWhat}</H><Tabs label={a.askWhat} set={set} list={w.options.map((_, q): Opt => ({ key: `q${q}`, label: t.asked[q]!, note: brief(w.pistes[q]!.subject), on: d?.d === q, pick: { ask, d: q } }))} /></> : null}</> : null}
        <div><H>{a.ruled}</H><ul className="mt-1.5 space-y-2">{w.options.map((o, q) => <li key={q}><p className="text-sm font-bold">{t.asked[q]} <span className="font-normal">{a.leftOf(o.filter((_, k) => !out(w, q, k)).length)}</span></p><p className="deposition text-[1.05rem] leading-snug">{o.map((_, k) => { const mine = w.mine.some((f) => f.d === q && f.v === k && !f.shared); return <span key={k}><span className={cn(out(w, q, k) && "line-through decoration-[var(--rouge)] decoration-2 opacity-70")}>{name(q, k)}</span>{mine ? <i aria-label={a.sealedMine} title={a.sealedMine} className="ml-1 inline-block size-2.5 rounded-full bg-[var(--rouge)]" /> : null}{k < o.length - 1 ? ", " : ""}</span>; })}</p></li>)}</ul><p className="mt-1.5 flex items-center gap-1.5 text-sm"><i aria-hidden className="inline-block size-2.5 rounded-full bg-[var(--rouge)]" />{a.sealedMine}</p></div>
      </>;
    }
    case "le-faux-coupable": {
      const w = v.world as ombres.FauxView, r = w.report, step = num(d?.denounce) ?? num(d?.examine) ?? num(d?.step), n = b.names[r.who]!;
      return <>
        <p className="deposition flex items-center gap-3 text-lg leading-snug"><Suspect who={r.who} t={plainLook(r.who)} className="w-12 shrink-0 bg-[var(--brouillard)]" />{a.accused(n, b.loot[r.loot]!)}</p>
        <p className="flex flex-wrap justify-between gap-x-4 font-bold"><span>{a.report(Math.min(w.at + 1, w.total), w.total)}</span><span>{a.credit(w.trust, w.max)}</span></p>
        {can ? <Note>{w.bare ? a.examineBare : a.pickStep}</Note> : null}
        <ol className="space-y-1.5">{r.lines.map((k, i) => { const note = w.notes[i], miss = w.tried.find((x) => x.step === i); return <li key={i}><button type="button" className="fiche w-full items-start" disabled={!can} aria-pressed={step === i} onClick={() => touch({ step: i })} style={note === false ? { borderLeftColor: "var(--rouge)" } : undefined}><b className="plaque text-xl">{i + 1}</b><span className="min-w-0"><b className="block text-sm">{t.steps[i]}{note === null ? "" : <span className={note ? "text-kola-600" : "text-laterite-600"}>, {note ? a.holds : a.rings}</span>}{miss ? <span className="text-laterite-600">, {miss.near ? a.nearMiss : a.cleared}</span> : null}</b><span className="deposition text-[1.05rem] leading-snug font-normal">{t.line(i, k, { who: r.who, place: r.place, loot: r.loot })}</span></span></button></li>; })}</ol>
        {can && step !== null ? <div className="pose space-y-2" key={step}><H>{step + 1}. {t.steps[step]}</H>
          {w.notes[step] === null && !w.bare ? <Tabs cols="" set={set} list={[{ key: "ex", label: a.examine, note: `${a.examineHint} ${sub(w.pistes[step]!)}`, on: d?.examine === step, pick: { examine: step } }]} /> : null}
          <p className="font-bold">{a.denounce}. {a.which}</p><Tabs cols="sm:grid-cols-2" label={a.which} set={set} list={t.flaws.map(([x, y], k): Opt => ({ key: `k${k}`, label: x, note: y, on: d?.denounce === step && d?.kind === k, pick: { denounce: step, kind: k }, red: true, off: w.tried.some((q) => q.step === step && q.kind === k) }))} /></div> : null}
      </>;
    }
    case "le-dossier-incomplet": {
      const w = v.world as ombres.DossierView, slot = num(d?.slot), page = num(d?.page), edge = (e: ombres.BurntEdge) => a.edge(e[0] === null ? a.burnt : b.placesShort[e[0]]!, e[1] === null ? a.burnt : time(e[1]), e[2] === null ? a.burnt : b.things[e[2]]!), hole = slot === null ? null : w.holes[slot]!, prev = hole ? w.pages[hole.at - 1] : null, next = hole ? w.pages[hole.at + 1] : null;
      return <>
        <Note>{a.needs}</Note>
        <H>{a.holes}</H><Tabs label={a.holes} set={touch} list={w.holes.map((h, i): Opt => ({ key: `h${i}`, label: a.hole(h.at + 1), note: h.put !== null ? a.filled : sub(h), on: slot === i, pick: { slot: i }, off: !can || h.put !== null }))} />
        {hole ? <dl className="pose bg-white px-3 py-2 leading-snug" key={slot}>{prev ? <><dt className="text-sm font-bold">{a.before}</dt><dd className="deposition text-lg">{edge(prev.b)}</dd></> : null}{next ? <><dt className="mt-1 text-sm font-bold">{a.after}</dt><dd className="deposition text-lg">{edge(next.a)}</dd></> : null}</dl> : can ? <Note>{a.pickHole}</Note> : null}
        <H>{a.loose}</H><Tabs label={a.loose} cols="" set={touch} list={w.loose.flatMap((q, i): Opt[] => { const miss = slot === null ? undefined : w.tried.find((x) => x.slot === slot && x.page === i); return q.used ? [] : [{ key: `p${i}`, label: <span className="deposition font-normal">{a.page(edge(q.page.a), edge(q.page.b))}</span>, note: miss ? a.why[miss.why] : undefined, on: page === i, pick: { page: i }, off: !can || !!miss, red: !!miss }]; })} />
      </>;
    }
    case "la-course-aux-preuves": {
      const w = v.world as ombres.CourseView, mine = w.mine === null ? null : w.sides[w.mine]!, stock = (i: number) => { const s = w.spots[i]!; return s.stock === null ? a.darkSpot : s.stock.length ? a.stock(s.stock.map((k) => t.proofs[k]).join(", ")) : a.empty; }, foe = (i: number) => w.spots[i]!.shut !== null && w.spots[i]!.shut !== w.mine;
      return <>
        {w.at !== null ? <p className="deposition text-lg leading-snug">{a.here(t.spotsLong[w.at]!)}</p> : null}
        {can && w.at !== null ? <><H>{a.go}</H><Tabs label={a.go} set={set} list={[w.at, ...w.exits].map((i): Opt => ({ key: `g${i}`, label: i === w.at ? a.stay : <span className="inline-block first-letter:uppercase">{t.spots[i]}</span>, note: `${foe(i) ? a.shut : stock(i)}. ${brief(w.spots[i]!.subject)}`, icon: <Spot i={i} className="w-10 shrink-0" />, on: d?.go === i, pick: { go: i }, off: foe(i) && i === w.at }))} />
          <Tabs cols="" set={set} list={[{ key: "scelle", label: a.seal, note: w.seals ? a.sealHint(w.seals) : a.noSeal, on: d?.seal === true, pick: { seal: true }, off: !w.seals, red: true }]} />
          <Crew v={v} show={(c) => { const x = c as { go?: number; seal?: boolean }; return x.seal ? a.seal : t.spots[x.go ?? 0]!; }} /></> : null}
        {mine ? <div><H>{a.held}</H><ul className="mt-1.5 flex gap-1.5">{mine.held.map((n, i) => <li key={i} className={cn("flex-1 bg-white pb-1 text-center text-xs leading-tight font-bold", !n && "opacity-45")}><Proof i={i} className="mx-auto w-10" />{t.proofs[i]}<b className="plaque block text-lg">{n}</b></li>)}</ul><p className="mt-1.5 text-sm font-bold">{Math.min(...mine.held) ? `${a.sets(Math.min(...mine.held))}. ` : ""}{(() => { const low = Math.min(...mine.held); return a.missing(mine.held.flatMap((n, i) => (n === low ? [t.proofs[i]!] : [])).join(", ")); })()}</p></div> : null}
      </>;
    }
    case "le-code-secret": {
      const w = v.world as ombres.CodeView, signs = w.signs[lang], solve = typeof d?.solve === "string" ? d.solve : null;
      return <>
        <div><H>{a.strip}</H><p className="deposition mt-1 text-2xl leading-relaxed tracking-wide break-words">{signs.map((s, i) => (s === null ? <span key={i}> {" "}</span> : <span key={i} className="mr-1 inline-block min-w-[1.1ch] border-b-2 border-[var(--rouge)] text-center">{s.c ? s.c.toUpperCase() : <span className="font-sans text-sm text-encre-3">{s.n}</span>}</span>))}</p></div>
        {can ? <><p className="font-bold">{a.triesLeft(w.tries)}{w.last ? `. ${a.lastKey}` : ""}</p>
          {w.last ? null : <><H>{a.keys}</H><Tabs label={a.keys} set={set} list={w.keys.map((k, i): Opt => ({ key: `k${i}`, label: a.key(i + 1), note: k.open ? a.opened : `${sub(k)}. ${a.gives(k.gives[lang])}`, on: d?.key === i, pick: { key: i }, off: k.open }))} /></>}
          <label className={cn("block border-l-[5px] border-[var(--rouge)] bg-white px-3 py-2.5", solve !== null && "outline-3 outline-[var(--lampe)]")}><span className="block font-bold">{a.write}</span><small className="block">{a.writeHint}</small><input type="text" aria-label={a.writeLabel} value={solve ?? ""} maxLength={80} autoComplete="off" autoCapitalize="characters" spellCheck={false} className="deposition mt-1.5 min-h-11 w-full border-2 border-[var(--color-encre)] bg-white px-2 text-lg uppercase" onChange={(e) => set(e.target.value || w.last ? { solve: e.target.value } : null)} /></label></> : null}
        {w.wrong.length ? <div><H>{a.wrong}</H><ul>{w.wrong.map((x, i) => <li key={i} className="deposition line-through decoration-[var(--rouge)]">{x}</li>)}</ul></div> : null}
      </>;
    }
    case "l-infiltre": {
      const w = v.world as ombres.InfiltreView, spy = w.mine === "infiltre", cell = num(d?.cell), face = num(d?.face), fit = Array.from({ length: w.size * w.size }, (_, c) => c).filter((c) => w.tips.every((x) => { const y = x.a ? c % w.size : Math.floor(c / w.size); return x.op === "avant" ? y < x.v : x.op === "apres" ? y >= x.v : y !== x.v; }));
      return <>
        {w.mine ? <p className={cn("px-3 py-2 leading-snug", spy ? "bg-[var(--rouge)] text-white" : "bg-[var(--color-ndop-100)]")}><b>{t.sides[w.mine]}.</b> {t.sideSay[w.mine]} {w.secret ? a.den(block(w.secret.den)) : ""}</p> : null}
        {can && w.phase === "enquete" && spy ? <><H>{a.lure}</H><Note>{a.lureHint}</Note><Cells size={w.size} on={num(d?.lure)} ban={w.secret?.den} pick={(c) => set({ lure: c })} /></> : null}
        {can && w.phase === "enquete" && !spy ? <><H>{a.consult}</H><Note>{a.consultHint}</Note><Tabs label={a.consult} set={set} list={v.seats.filter((s) => !s.me).map((s): Opt => ({ key: `c${s.i}`, label: s.short, note: sub(w.mates[s.i]!), icon: <Detective look={s.look} className="w-9 shrink-0" />, on: d?.consult === s.i, pick: { consult: s.i } }))} /></> : null}
        {can && w.phase === "rapport" ? <><H>{a.final}</H><Note>{spy ? a.fake : a.cellHint}</Note><Cells size={w.size} on={cell} fit={fit} pick={(c) => touch({ cell: c })} /><H>{a.face}</H><Tabs label={a.face} set={touch} list={v.seats.filter((s) => !s.me).map((s): Opt => ({ key: `f${s.i}`, label: s.short, note: w.tips.filter((x) => x.from === s.i).map((x) => t.tip(x.a, x.op, x.v)).join(". "), icon: <Detective look={s.look} className="w-9 shrink-0" />, on: face === s.i, pick: { face: s.i } }))} /></> : null}
        {spy ? null : <div><H>{a.tips}</H>{w.tips.length ? <><p className="text-sm font-bold">{a.fitsAll(fit.length)}</p><ul className="mt-1 space-y-1">{w.tips.map((x, i) => <li key={i} className="deposition flex items-center gap-2 text-[1.05rem] leading-snug"><Detective look={v.seats[x.from]!.look} className="w-8 shrink-0" /><span>{t.tip(x.a, x.op, x.v)}, {a.from(who(x.from))}</span></li>)}</ul></> : <Note>{a.noTip}</Note>}</div>}
      </>;
    }
    case "la-conference-de-presse": {
      const w = v.world as ombres.PresseView, sort = (d?.sort as Say | undefined) ?? w.lines.map(() => null);
      return <>
        <p className="font-bold">{a.goal(w.trust, w.goal)}</p>
        {can ? <><H>{a.sort}</H><ol className="space-y-3">{w.lines.map((x, i) => <li key={x} className="bg-white px-3 py-2.5"><p className="deposition text-lg leading-snug"><b className="plaque mr-1.5">{i + 1}</b>{t.lines[x]}</p><div role="group" aria-label={`${a.sort} ${i + 1}`} className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">{t.natures.map((n, k) => <button key={n} type="button" title={t.natureSay[k]} className="fiche justify-center !px-1 text-center" aria-pressed={sort[i] === k} onClick={() => { const next = [...sort]; next[i] = k; set({ ...d, sort: next }); }}>{n}</button>)}</div></li>)}</ol>
          <H>{a.mic}</H><Note>{a.micHint}</Note><Tabs label={a.mic} cols="sm:grid-cols-3" set={touch} list={w.mics.map((m, i): Opt => ({ key: `m${i}`, label: brief(m.subject), note: m.topic, on: d?.mic === i, pick: { mic: i } }))} />
          <dl className="grid gap-x-4 text-sm sm:grid-cols-2">{t.natures.map((n, k) => <div key={n}><dt className="inline font-bold">{n}{b.colon}</dt><dd className="inline">{t.natureSay[k]}</dd></div>)}</dl></> : null}
        {w.past.length ? <details><summary className="lien cursor-pointer">{a.past}</summary><ul className="mt-1 space-y-1.5">{[...w.past].reverse().map((p, i) => <li key={i} className="deposition leading-snug">{t.lines[p.line]} <b className={cn("font-sans text-sm", p.said === p.nature ? "text-kola-600" : p.said === 3 ? "" : "text-laterite-600")}>{t.natures[p.nature]}{p.said === p.nature ? "" : `, ${a.said(t.natures[p.said]!.toLowerCase())}`}</b></li>)}</ul></details> : null}
      </>;
    }
    case "le-dernier-detective": {
      const w = v.world as ombres.DernierView, soft = whispering(w), struck = struckOf(v, d), left = w.suspects.map((_, i) => i).filter((i) => !struck.includes(i)), keep = d?.memo, me = w.me;
      return <>
        <p className="font-bold">{a.standing(w.agents.filter((x) => x.alive).length)}. {me?.alive ? a.late(me.late, w.maxLate) : ""}</p>
        {soft ? <p className="bg-[var(--color-ndop-100)] px-3 py-2 leading-snug">{me!.alive ? a.solvedWait : a.whisperHint}</p> : null}
        {can ? <><H>{soft ? a.whisper : b.act.follow}</H><Tabs label={b.act.follow} set={(x) => set({ ...x, memo: keep })} list={w.pistes.map((p, i): Opt => ({ key: `p${i}`, label: b.traits[i]!, note: sub(p), icon: <TraitIcon t={i} v={0} className="w-8 shrink-0" />, on: d?.piste === i, pick: { piste: i }, off: !soft && p.seen >= 1 }))} />
          {soft ? null : <><H>{a.accuse}</H><Note>{b.act.struck(struck.length, w.suspects.length)}. {a.accusePick} {a.accuseSure}</Note><Tabs label={a.accuse} set={(x) => set({ ...x, memo: keep })} list={left.map((i): Opt => { const s = w.suspects[i]!; return { key: `a${i}`, label: b.names[s.who]!, note: s.t.map((x, k) => b.details[k]![x]).join(", "), on: d?.accuse === i, pick: { accuse: i }, red: true }; })} />
            {struck.length ? <details><summary className="lien cursor-pointer">{b.act.strikeList}</summary><div className="flex flex-wrap gap-1.5">{struck.map((i) => <button key={i} type="button" className="fiche line-through" onClick={() => touch({ toggle: i })}>{b.names[w.suspects[i]!.who]}</button>)}</div></details> : null}</>}</> : null}
        {([[b.act.clues, w.clues], [a.shared, w.shared]] as const).map(([title, list], k) => (k && !list.length ? null : <div key={k}><H>{title}</H>{list.length ? <ul className="mt-1 space-y-1">{list.map((c, i) => <li key={i} className="deposition flex items-center gap-2 text-[1.02rem] leading-snug"><TraitIcon t={c.t} v={c.v} className="w-7 shrink-0" />{clueText(b, c)}</li>)}</ul> : <Note>{b.act.noClue}</Note>}</div>))}
      </>;
    }
    case "le-cas-impossible": {
      const w = v.world as ombres.ImpossibleView, story = t.seasons[w.season % t.seasons.length]!, ch = story.chapters[w.chapter]!, grid = gridOf(w, d), keep = d?.memo ?? { k: "grille", v: grid }, last = settled(w), name = (q: number, k: number) => optionName(b, q + 1, w.options[q]![k]!), tried = w.tried.at(-1), full = grid.every((r) => r.every((x) => x !== null));
      return <>
        <div><p className="text-sm font-bold">{story.title}, {a.chapter(w.chapter + 1).toLowerCase()}</p><h2 className="text-2xl">{ch.t}</h2><p className="deposition mt-1 text-lg leading-snug">{ch.x}</p></div>
        {can && !last ? <><H>{a.envelopes}</H><Tabs label={a.envelopes} set={(x) => set({ ...x, memo: keep })} list={w.clues.flatMap((c, i): Opt[] => (c.link ? [] : [{ key: `e${i}`, label: a.envelope(i + 1), note: sub(c), on: d?.open === i, pick: { open: i } }]))} /></> : null}
        <div><H>{a.links}</H>{w.clues.some((c) => c.link) ? <ol className="mt-1 space-y-1">{w.clues.map((c, i) => (c.link ? <li key={i} className="deposition flex gap-2 text-[1.05rem] leading-snug"><b className="plaque">{i + 1}</b>{t.link(said(c.link, w))}</li> : null))}</ol> : <Note>{a.noLink}</Note>}</div>
        {can ? <><H>{a.grid}</H><Note>{a.gridHint}</Note><div className="space-y-3">{w.who.map((x, p) => <fieldset key={x} className="space-y-1.5 bg-white px-3 py-2"><legend className="flex items-center gap-2 font-bold"><Suspect who={x} t={plainLook(x)} className="w-9" />{b.names[x]}</legend>{w.options.map((o, q) => <Choose key={q} label={t.asked[q + 1]!} value={grid[q]![p] ?? null} options={o.map((_, k) => ({ v: k, t: name(q, k), off: grid[q]!.some((y, z) => z !== p && y === k) }))} onChange={(k) => { const n = grid.map((r) => [...r]); n[q]![p] = k; set({ ...d, memo: { k: "grille", v: n } }); }} />)}</fieldset>)}</div>
          {last ? <p className="font-bold">{a.lastTry} {a.triesLeft(w.tries)}</p> : null}{tried ? <p className="font-bold">{a.tried(tried.good, w.who.length * w.options.length)}</p> : null}
          {last ? null : <Tabs cols="" set={set} list={[{ key: "rendre", label: a.hand, note: a.triesLeft(w.tries), on: d?.hand === true, pick: { hand: true, memo: keep }, off: !full, red: true }]} />}</> : null}
      </>;
    }
    default: return null;
  }
}
/** Le plan du quartier en boutons, pour jouer sans la scène. */
function Cells({ size, on, fit, ban, pick }: { size: number; on: number | null; fit?: number[]; ban?: number; pick: (c: number) => void }) {
  return <div role="group" className="grid w-fit gap-1" style={{ gridTemplateColumns: `repeat(${size}, minmax(2.9rem, 3.4rem))` }}>{Array.from({ length: size * size }, (_, c) => <button key={c} type="button" className={cn("fiche justify-center !px-0 text-center", fit && !fit.includes(c) && "opacity-45")} disabled={c === ban} aria-pressed={on === c} onClick={() => pick(c)}>{block(c)}</button>)}</div>;
}
/** Ce que choisissent les coéquipiers, pour ne pas faire deux fois la même chose. */
export function Crew({ v, show }: { v: MatchView; show: (c: unknown) => string }) { return v.picks.length ? <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{v.picks.map((p) => <li key={p.seat} className="flex items-center gap-1.5"><Detective look={v.seats[p.seat]!.look} team={v.seats[p.seat]!.team} className="w-7" /><span><b>{v.seats[p.seat]!.short}</b> {show(p.choice)}</span></li>)}</ul> : null; }
