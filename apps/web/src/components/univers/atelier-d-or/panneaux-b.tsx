"use client";

import { useA } from "@/i18n/atelier-client";
import { cn } from "@/lib/cn";
import { Artisan, Points } from "./art";
import { donnables, list, monde, num, partage, revenues } from "./choix";
import { Case, Dit, H, Liste, Note, Theme, Tx, commune, type Panneau } from "./pieces";

export function Pression({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "pression"), k = num(d.tache), x = k === null ? null : w.taches[k]!, four = w.poste === 2;
  return <>
    <p><b className="filigrane text-xl">{t.postes[w.poste]}</b><span className="block text-sm">{a.sand(w.grain, w.sand)}. {a.cracks(w.felures, w.max)}.</span></p>
    <H n={1}>{a.tasks}</H>
    <div role="group" aria-label={a.tasks} className="grid gap-1.5">{w.taches.map((y, i) => <Case key={i} on={k === i} off={!can || y.faite} pick={() => met({ tache: i })}><span className="numero">{i + 1}</span><span className="min-w-0 flex-1">{y.rang === null ? <Tx>{y.dit}</Tx> : a.place(y.rang)}<small><Tx>{y.rang === null ? sujet(y.subject, y.notion) : y.ask}</Tx></small></span>{y.faite ? <b className="text-[var(--jade)]">{a.done}</b> : null}</Case>)}</div>
    {x ? <><H n={2}>{x.rang !== null ? a.whichStep : four ? a.trueOrNot : a.whichAnswer}</H>{x.rang === null ? <Note><Tx>{x.ask}</Tx></Note> : null}<Liste label={a.whichAnswer} options={four ? [a.goodPiece, a.crackedPiece] : x.opts} value={num(d.rep)} pick={(i) => met({ rep: i })} can={can} cols={four ? "grid-cols-2" : ""} /></> : null}
  </>;
}

export function Chef({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "chef"), boss = v.seats[w.chef]!, x = w.mienne === null ? null : w.taches[w.mienne]!;
  const etat = <details><summary className="lien cursor-pointer">{a.orders}</summary><ul className="space-y-1">{w.taches.map((y, i) => <li key={i} className="flex gap-2 leading-snug"><span className="numero">{i + 1}</span><span className="min-w-0"><Tx>{y.left}</Tx><span className="text-sm text-encre-2"> {sujet(y.subject)}{y.etat === "validee" ? `, ${a.validated}` : ""}</span></span></li>)}</ul></details>;
  if (w.phase === "travail" || !can || !Array.isArray(d.taches)) return <>
    <p className="filigrane text-lg">{boss.me ? a.youLead : a.chiefIs(boss.short)}</p>
    {x?.opts ? <><H>{a.yourTask}</H><Theme sujet={sujet(x.subject, x.notion)} /><p className="font-bold"><Tx>{x.ask}</Tx></p><p className="text-lg"><Tx>{x.left}</Tx></p><Note>{v.me !== null && w.fortes[v.me] === x.subject ? a.easyForYou : a.hardForYou}</Note><Liste label={a.yourTask} options={x.opts} value={num(d.rep)} pick={(i) => met({ rep: i })} can={can} /></> : null}{etat}</>;
  const back = revenues(w), valide = d.valide as (boolean | null)[], taches = list(d.taches), free = donnables(w, d);
  return <>
    <p className="filigrane text-lg">{a.youLead}</p>
    {back.length ? <><H n={1}>{a.check}</H><ul className="space-y-2">{back.map((i, j) => { const y = w.taches[i]!; return <li key={i} className="plaquette px-3 py-2"><p className="text-sm"><Tx>{y.ask}</Tx></p><p><Dit c={{ left: y.left, right: y.rep ?? "" }} /></p><div className="mt-1.5 grid grid-cols-2 gap-1.5">{[true, false].map((ok) => <Case key={String(ok)} on={valide[j] === ok} pick={() => met({ valide: valide.map((z, n) => (n === j ? ok : z)) })}>{ok ? a.approve : a.sendBack}</Case>)}</div></li>; })}</ul></> : null}
    {free.length ? <><H n={back.length ? 2 : undefined}>{a.share}</H><Note>{a.left(free.length)}</Note><button type="button" className="petale nacre petit" onClick={() => met({ taches: partage(w, d) })}>{a.autoShare}</button>
      <ul className="space-y-1.5">{v.seats.map((s) => <li key={s.i} className="flex items-center gap-2"><Artisan look={s.look} className="w-9 shrink-0" /><label className="min-w-0 flex-1 font-bold">{s.me ? t.play.you : s.short}<span className="block text-sm font-normal text-encre-2">{a.strong(sujet(w.fortes[s.i]!))}</span>
        <select className="mt-0.5 min-h-11 w-full rounded-lg border-[2.5px] border-[var(--lilas2)] bg-white px-2 font-normal" value={taches[s.i] ?? -1} onChange={(e) => { const n = Number(e.target.value); met({ taches: taches.map((z, k) => (k === s.i ? n : z === n ? -1 : z)) }); }}><option value={-1}>{a.none}</option>{free.map((i) => <option key={i} value={i}>{`${i + 1}. ${sujet(w.taches[i]!.subject)}, ${w.taches[i]!.left}`}</option>)}</select></label></li>)}</ul></> : null}{etat}
  </>;
}

export function Mystere({ v, d, met, can }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "mystere");
  return <>
    {w.trouve ? <p className="font-bold">{t.mots.trouve}</p> : <p><b className="filigrane text-xl">{a.worth(w.prix)}</b><span className="block text-sm">{a.tries(w.essais)}</span></p>}
    <H>{a.jars}</H><div role="group" aria-label={a.jars} className="grid gap-1.5">{w.bocaux.map((b, i) => b ? <div key={i} className="alveole !items-start"><span className="numero">{i + 1}</span><span className="min-w-0 font-normal"><small className="!mt-0"><Tx>{b.ask}</Tx></small><Dit c={b} /></span></div> : <Case key={i} on={d.gouter === i} off={!can} pick={() => met({ gouter: i })}><span className="numero">{i + 1}</span>{a.open}</Case>)}</div>
    {v.me === null || w.trouve ? null : <><H>{a.nameIt}</H><Liste label={a.nameIt} options={w.noms} value={num(d.nommer)} pick={(i) => met({ nommer: i })} can={can} cols="sm:grid-cols-2" sans={(i) => (w.faux.includes(i) ? a.notThis : null)} /></>}
    {w.devoile ? <Note><Tx>{a.wasIt(w.noms[w.devoile.nom]!)}</Tx></Note> : null}
  </>;
}

export function Recette({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "recette"), ordre = list(d.ordre) as number[], doses = list(d.doses) as number[], n = w.etapes.length, total = doses.reduce((x, y) => x + y, 0);
  const swap = (i: number, j: number) => { const o = [...ordre]; [o[i], o[j]] = [o[j]!, o[i]!]; met({ ordre: o }); }, gouts = <>{w.gouts.length ? <><H>{a.tasted}</H><ol className="space-y-1">{w.gouts.map((g, i) => <li key={i} className="flex gap-2 leading-snug"><span className="numero">{i + 1}</span><span>{a.tasteLine(g.place, g.justes, n)}<span className="block text-sm text-encre-2">{g.ordre.map((e) => `${"ABCDEF"[e]}${g.doses[e]}`).join(" ")}</span></span></li>)}</ol></> : null}</>;
  if (!ordre.length) return <><Theme sujet={sujet(w.subject, w.notion)} /><p className="font-bold"><Tx>{w.ask}</Tx></p>{w.recette ? <ol className="space-y-1">{w.recette.ordre.map((e, i) => <li key={e} className="flex gap-2"><span className="numero">{i + 1}</span><span className="min-w-0"><Tx>{w.etapes[e]!}</Tx> <b>{a.dose(w.recette!.doses[e]!)}</b></span></li>)}</ol> : null}{gouts}</>;
  return <>
    <Theme sujet={sujet(w.subject, w.notion)} /><p className="font-bold"><Tx>{w.ask}</Tx></p>
    <H>{a.order}, {a.doses.toLowerCase()}</H>
    <ol className="space-y-2">{ordre.map((e, i) => <li key={e} className="plaquette px-3 py-2"><div className="flex items-center gap-2"><span className="numero" aria-hidden>{"ABCDEF"[e]}</span><span className="min-w-0 flex-1 leading-snug"><Tx>{w.etapes[e]!}</Tx></span>
      <button type="button" className="touche" aria-label={`${a.up}${t.colon}${w.etapes[e]}`} disabled={!can || i === 0} onClick={() => swap(i, i - 1)}><svg viewBox="0 0 20 20" className="w-4" aria-hidden><path d="M3 14 10 6l7 8" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /></svg></button><button type="button" className="touche" aria-label={`${a.down}${t.colon}${w.etapes[e]}`} disabled={!can || i === n - 1} onClick={() => swap(i, i + 1)}><svg viewBox="0 0 20 20" className="w-4" aria-hidden><path d="m3 6 7 8 7-8" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" /></svg></button></div>
      <div role="group" aria-label={`${a.doses}${t.colon}${w.etapes[e]}`} className="mt-1.5 grid grid-cols-3 gap-1.5">{[1, 2, 3].map((x) => <button key={x} type="button" className="touche" aria-label={a.dose(x)} aria-pressed={doses[e] === x} disabled={!can} onClick={() => met({ doses: doses.map((y, k) => (k === e ? x : y)) })}><Points n={x} c="#e8452c" /></button>)}</div></li>)}</ol>
    <p className={cn("font-bold", w.mesures && total !== w.mesures ? "text-[var(--vermillon)]" : "")} aria-live="polite">{w.mesures ? a.total(total, w.mesures) : a.noTotal}</p>{gouts}
  </>;
}

export function Innovation({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "innovation"), o = num(d.oeuvre), x = o === null ? null : w.mur[o]!, c = num(d.cite), g = num(d.change), q = x && commune(x.cellules);
  const marque = (y: (typeof w.mur)[number]["cellules"][number]) => [y.mieux ? a.improved : "", y.moi ? a.byYou : ""].filter(Boolean).join(", ");
  return <>
    {v.step === "out" ? <Note>{a.closed}</Note> : null}
    <H n={1}>{a.drafts}</H><div role="group" aria-label={a.drafts} className="grid gap-1.5 sm:grid-cols-2">{w.mur.map((y, i) => <Case key={i} on={o === i} off={!can || y.mienne || y.or} pick={() => met({ oeuvre: i })}><span className="numero">{i + 1}</span><span className="min-w-0"><Tx>{y.notion}</Tx><small>{[sujet(y.subject), y.mienne ? a.yours : "", y.or ? a.golden : ""].filter(Boolean).join(", ")}</small></span></Case>)}</div>
    {x && o !== null ? <>{q ? <Note><Tx>{q}</Tx></Note> : null}
      <H n={2}>{a.citeWhich}</H><div role="group" aria-label={a.citeWhich} className="grid gap-1.5">{x.cellules.map((y, i) => <Case key={i} on={c === i} off={!can || y.moi} pick={() => met({ cite: i, ...(g === i ? { change: undefined, rep: undefined } : {}) })}><span className="min-w-0"><Dit c={y} q={q ? null : y.ask} />{marque(y) ? <small>{marque(y)}</small> : null}</span></Case>)}</div>
      <H n={3}>{a.changeWhich}</H><div role="group" aria-label={a.changeWhich} className="grid gap-1.5">{x.cellules.map((y, i) => <Case key={i} on={g === i} off={!can || c === i} pick={() => met({ change: i })}><span className="min-w-0"><Dit c={y} q={q ? null : y.ask} /></span></Case>)}</div>
      {g === null ? null : <><H n={4}>{a.forWhat}</H><Liste label={a.forWhat} options={x.cellules[g]!.opts} value={num(d.rep)} pick={(i) => met({ rep: i })} can={can} sans={(i) => (x.cellules[g]!.opts[i] === x.cellules[g]!.right ? a.now : null)} /></>}</> : null}
  </>;
}

export function Marche({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "marche"), f = num(d.fait), e = num(d.etal);
  if (w.phase === "atelier") {
    const x = f === null ? null : w.atelier[f]!, b = num(d.bonne), g = list(d.pieges) as number[];
    return <>
      <H n={1}>{a.riddle}</H><div role="group" aria-label={a.riddle} className="grid gap-1.5">{w.atelier.map((y, i) => <Case key={i} on={f === i} off={!can} pick={() => met({ fait: i })}><span className="min-w-0"><small className="!mt-0"><Tx>{y.ask}</Tx></small><Tx>{y.left}</Tx><small>{sujet(y.subject, y.notion)}</small></span></Case>)}</div>
      {x ? <><H n={2}>{a.goodAnswer}</H><Liste label={a.goodAnswer} options={x.opts} value={b} pick={(i) => met({ bonne: i })} can={can} cols="sm:grid-cols-2" />
        <H n={3}>{a.trap} ({g.length}/2)</H><Note>{a.makeHint}</Note><div role="group" aria-label={a.trap} className="grid gap-1.5 sm:grid-cols-2">{x.opts.map((y, i) => <Case key={i} on={g.includes(i)} off={!can || b === i} pick={() => met({ piege: i })}><span><Tx>{y}</Tx></span></Case>)}</div></> : null}
    </>;
  }
  const x = e === null ? null : w.etal[e]!;
  return <>
    <H n={1}>{a.stall}</H><Note>{a.stallHint}</Note>
    <div role="group" aria-label={a.stall} className="grid gap-1.5">{w.etal.map((y, i) => <Case key={i} on={e === i} off={!can || y.mienne || y.moi !== null} pick={() => met({ etal: i })}><span className="numero">{i + 1}</span><span className="min-w-0 flex-1"><Tx>{y.left}</Tx><small>{[y.subject ? sujet(y.subject) : "", y.origine === "vitrine" ? a.fromShow : "", y.mienne ? a.yourRiddle : "", y.moi === "reussie" ? a.solved : y.moi === "ratee" ? a.failed : "", y.bijou ? a.jewel : "", a.playedBy(y.joue)].filter(Boolean).join(", ")}{y.good !== null ? <span className="block"><Tx>{a.goodWas(y.opts[y.good]!)}</Tx></span> : null}</small></span></Case>)}</div>
    {x ? <><H n={2}><Tx>{x.left}</Tx></H><Note><Tx>{x.ask}</Tx></Note><Liste label={a.whichAnswer} options={x.opts} value={num(d.rep)} pick={(i) => met({ rep: i })} can={can} /></> : null}
  </>;
}

export function Specialites({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "specialites"), nom = (i: number | null) => (i === null ? "" : w.champs[i]!.label || sujet(w.champs[i]!.subject)), rivaux = v.seats.filter((s) => s.i !== v.me && w.stands[s.i]!.public > 0), arg = num(d.arg);
  if (w.phase === "choix") return <><H>{a.speciality}</H><div role="group" aria-label={a.speciality} className="grid gap-1.5 sm:grid-cols-2">{w.champs.map((x, i) => <Case key={i} on={d.champ === i} off={!can} pick={() => met({ champ: i })}><span><Tx>{nom(i)}</Tx>{x.label ? <small>{sujet(x.subject)}</small> : null}</span></Case>)}</div></>;
  const me = v.me === null ? null : w.stands[v.me]!;
  return <>
    <p>{me ? <b className="filigrane block text-xl"><Tx>{nom(me.champ)}</Tx>{t.colon}{a.crowd(me.public)}</b> : null}<span className="text-sm">{a.centre(w.centre)}.</span></p>
    {w.args ? <><H>{a.show}</H>{commune(w.args) ? <Note><Tx>{w.args[0].ask}</Tx></Note> : null}<p className="text-sm font-bold">{a.whichHolds}</p><div role="group" aria-label={a.whichHolds} className="grid gap-1.5">{w.args.map((x, i) => <Case key={i} on={arg === i} off={!can} pick={() => met({ arg: i })}><span><Dit c={x} q={commune(w.args!) ? null : x.ask} /></span></Case>)}</div>
      <p className="text-sm font-bold">{a.aim}</p><div role="group" aria-label={a.aim} className="grid grid-cols-3 gap-1.5">{a.aims.map((x, i) => <Case key={x} on={d.expose === i + 1} off={!can} pick={() => met({ expose: i + 1 })}><span>{x}<small>{a.aimHint(w.gains.expose + i)}</small></span></Case>)}</div></> : null}
    {v.me === null ? null : <><H>{a.challenge}</H><Note>{rivaux.length ? a.challengeHint(w.gains.defi, w.gains.tenu) : a.noRival}</Note></>}
    <div role="group" aria-label={a.whom} className="grid gap-1.5 sm:grid-cols-2">{(v.me === null ? v.seats : rivaux).map((s) => <Case key={s.i} on={d.defie === s.i} off={!can} pick={() => met({ defie: s.i })}><Artisan look={s.look} className="w-8 shrink-0" /><span className="min-w-0">{s.short}<small><Tx>{nom(w.stands[s.i]!.champ)}</Tx>, {a.crowd(w.stands[s.i]!.public)}</small></span></Case>)}</div>
  </>;
}

