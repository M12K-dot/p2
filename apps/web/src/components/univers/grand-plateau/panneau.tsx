"use client";
import { plateau as P } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { useP } from "@/i18n/plateau-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Pierre, Signe } from "./art";
import { donnables, donnees, merge, nomCase, num, regle, reliable, tient, type Draft } from "./choix";
import { couleur } from "./recit";

const Mot = ({ children }: { children: React.ReactNode }) => <p className="leading-snug">{children}</p>;
type Choix = { key: string; on: boolean; title: React.ReactNode; note?: string; off?: boolean; icon?: React.ReactNode; pick: () => void };
const Rangee = ({ label, list, cols }: { label: string; list: Choix[]; cols: string }) => <div role="group" aria-label={label}><p className="mb-1.5 text-sm font-bold">{label}</p><div className={cn("grid gap-2", cols)}>{list.map((o) => <button key={o.key} type="button" className="creux" aria-pressed={o.on} disabled={o.off} onClick={o.pick}>{o.icon}<span>{o.title}{o.note ? <small>{o.note}</small> : null}</span></button>)}</div></div>;
/** Une petite pièce, dans le sens où elle se posera. */
function Piece({ size, turn }: { size: number; turn: number }) { const q = P.PIECES[size - 1]!.map(([a, b]) => { let [x, y] = [a as number, b as number]; for (let k = 0; k < turn; k++) [x, y] = [-y, x]; return [x, y] as const; }), mx = Math.min(...q.map((z) => z[0])), my = Math.min(...q.map((z) => z[1])); return <svg viewBox="0 0 30 30" className="size-8 shrink-0" aria-hidden>{q.map(([x, y], i) => <rect key={i} x={2 + (x - mx) * 13} y={2 + (y - my) * 13} width="12" height="12" rx="3.500" fill="#54321f" />)}</svg>; }

/** Le score de chaque couleur, toujours visible. */
export function Scores({ v }: { v: MatchView }) {
  const p = useP(), r = regle(v); if (!r || r.mode === "la-reconstruction") return null; const total = r.cup?.total ?? r.w.scores, duel = r.mode === "le-duel-des-strateges" ? (r.w as P.DuelView) : null, top = Math.max(...total);
  return <ul aria-label={p.act.score} className="grid auto-cols-fr grid-flow-col gap-1.5">{total.map((n, c) => {
    const mates = duel ? [duel.foes[c]!] : v.seats.filter((s) => couleur(v, s.i) === c).map((s) => s.i), me = c === r.w.mine, socle = r.mode === "le-defi-du-maitre" && c === 1, first = v.seats[mates[0] ?? -1];
    return <li key={c} className={cn("dalle flex flex-col items-center px-1 pt-1.5 pb-2 text-center", me && "outline-3 -outline-offset-2 outline-[var(--or)]")}><Pierre c={c} k={c} className="w-9 sm:w-11" /><b className="taille text-2xl tabular-nums">{n}</b><span className="w-full truncate px-0.5 text-xs leading-tight">{socle ? p.words.master : me ? p.play.you : mates.length > 1 ? p.stones[c] : first?.short ?? p.stones[c]}{r.cup ? <span className="block opacity-75">{p.act.worth(r.w.scores[c] ?? 0)}</span> : mates.length > 1 && !socle ? <span className="block opacity-75">{p.act.mates(mates.length - 1)}</span> : null}{n === top && n > 0 ? <span className="sr-only"> (1)</span> : null}</span></li>;
  })}</ul>;
}

/** Ce qu'on sait de la partie, et le coup qu'on prépare. La scène et la liste choisissent les mêmes cases. */
export function Panneau({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; can: boolean }) {
  const p = useP(), a = p.act, lang = useLocale(), r = regle(v); if (!r) return null;
  const { mode, w, cup } = r, K = (i: number) => nomCase(w.carte, i), touch = (c: unknown) => set(merge(v, d, c)), at = num(d?.at), mine = w.mine, last = w.round >= w.rounds;
  const brief = (i: number) => { const t = w.topics[w.zone[i]!]; return t ? { sub: shortSubject(t.subject, v.subjects[t.subject] ?? t.subject, lang), topic: t.topic } : null; };
  /** Ce que vaut une case, et ce qu'elle demande : les mêmes mots dans la liste et sur la carte du choix. */
  const facts = (i: number): string[] => {
    switch (mode) {
      case "la-conquete": { const n = (w as P.ConqueteView).value[i]!; return [a.worth(n), ...(n > 1 ? [a.harder] : [])]; }
      case "l-encerclement": { const n = (w as P.EncerclementView).alert.filter((g) => g.own !== mine && g.last === i).reduce((s, g) => s + g.cells.length, 0); return n ? [a.catches(n), a.harder] : []; }
      case "le-territoire-conteste": { const c = w as P.ContesteView, o = w.own[i]!; return [o === P.LIBRE ? a.free : o === mine ? a.steady(c.grip[i]!, c.gripMax) : a.push(c.grip[i]!), ...(c.top.includes(i) ? [a.onTop] : []), ...(o >= 0 && o !== mine ? [a.harder] : [])]; }
      case "le-sacrifice-strategique": { const k = (w as P.SacrificeView).peaks.find((x) => x.at === i); return k ? [a.peak(k.cost, k.value), a.harder] : []; }
      case "le-plateau-mysterieux": { const m = w as P.MysterieuxView; return m.known.includes(i) ? [a.probed(!!m.gem[i])] : []; }
      case "le-duel-des-strateges": { const n = (w as P.DuelView).value[i]; return [n === null || n === undefined ? a.veiled : a.worth(n)]; }
      case "la-grande-carte": { const m = w as P.CarteView, free = w.own[i] === P.LIBRE, sent = mine === null ? 0 : m.push[i]![mine as 0 | 1]; return [...(m.city.includes(i) ? [a.city(m.cityWorth), a.harder] : []), ...(m.need * (free ? 1 : 2) > 1 ? [a.need(m.need * (free ? 1 : 2), free)] : []), ...(sent ? [a.sent(sent)] : [])]; }
      case "les-zones-speciales": { const z = (w as P.ZonesView).zones.find((x) => x.at === i); return z ? [`${p.powers[z.p]![0]}${p.colon}${p.powers[z.p]![1]}`, a.harder] : []; }
      case "la-reconstruction": return (w as P.ReconstructionView).keys.includes(i) ? [a.key, a.harder] : [];
      case "le-defi-du-maitre": return (w as P.MaitreView).eyes.includes(i) ? [a.looked] : [];
      case "la-guerre-des-frontieres": { const f = w as P.FrontieresView, o = w.own[i]!; return o === P.LIBRE ? [a.free] : o === mine ? [a.guard] : [a.attack(p.camps[o]!), ...(f.guard[i] ? [a.guarded] : []), a.harder]; }
      case "le-plateau-vivant": { const to = (w as P.VivantView).next.reduce((x, m) => P.bouge(w.carte, m)[x]!, i); return to === i ? [] : [a.lands(K(to))]; }
      default: return [];
    }
  };
  const label = (i: number) => { const b = brief(i); return [K(i), b ? b.sub : a.hidden, ...facts(i)].join(", "); };

  const extra = () => {
    switch (mode) {
      case "la-conquete": return mine === null ? null : <Mot>{a.clearings((w as P.ConqueteView).clear.filter((c) => c === mine).length)}</Mot>;
      case "l-encerclement": { const e = w as P.EncerclementView, al = [...e.alert].sort((x, y) => y.cells.length - x.cells.length); return <>{mine === null ? null : <ul className="space-y-1">{al.slice(0, 4).map((g, i) => <li key={i} className={cn("rounded-lg px-3 py-1.5 leading-snug font-bold", g.own === mine ? "bg-[var(--color-laterite-50)]" : "bg-[var(--color-soleil-100)]")}>{g.own === mine ? a.alertMine(g.cells.length, K(g.last)) : a.alertFoe(g.cells.length, K(g.last))}</li>)}</ul>}{mine === null || !(e.taken[0]! + e.taken[1]!) ? null : <Mot>{a.taken(e.taken[mine]!, e.taken[1 - mine]!)}</Mot>}</>; }
      case "le-territoire-conteste": { const c = w as P.ContesteView; return mine === null ? null : <><Mot>{a.held(c.held[mine]!, c.held[1 - mine]!, c.top.length)} {a.goal(c.goal)}.</Mot>{c.next ? <Mot>{a.moves}</Mot> : null}</>; }
      case "le-sacrifice-strategique": {
        const s = w as P.SacrificeView, peak = s.peaks.find((x) => x.at === at), give = (d?.give as number[] | undefined) ?? [];
        if (!can) return null; if (!peak) return s.peaks.some((x) => w.open.includes(x.at)) ? null : <Mot>{a.peakFar}</Mot>;
        return <div><p className="flex items-baseline justify-between gap-3 font-bold"><span>{a.give}</span><span className="tabular-nums">{a.given(give.length, peak.cost)}</span></p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{donnables(s).map((i) => <button key={i} type="button" className="creux !min-h-11 !px-2.5 tabular-nums" aria-pressed={give.includes(i)} disabled={!give.includes(i) && give.length >= peak.cost + s.over} onClick={() => touch({ give: i })}>{K(i)}</button>)}</div>
          <p className="mt-1.5 flex flex-wrap gap-x-5"><button type="button" className="lien" onClick={() => set({ at, give: donnees(s, peak.at) })}>{a.auto}</button>{give.length ? <button type="button" className="lien" onClick={() => set({ at, give: [] })}>{a.clear}</button> : null}</p><p className="text-sm">{a.more(s.over)}</p></div>;
      }
      case "le-plateau-mysterieux": { const m = w as P.MysterieuxView; return <>{can ? <Rangee label={a.gesture} cols="grid-cols-2" list={[{ key: "ouvrir", title: a.open, note: a.openHint, on: d?.sonde !== true, pick: () => touch({ sonde: false }) }, { key: "sonder", title: a.probe, note: a.probeHint, on: d?.sonde === true, pick: () => touch({ sonde: true }) }]} /> : null}{can && d?.sonde === true && at !== null && m.known.includes(at) ? <p className="font-bold text-[var(--color-laterite-700)]">{a.already}</p> : null}<Mot>{a.gems(m.left)}</Mot></>; }
      case "la-conquete-chronometree": case "le-territoire-partage": {
        const size = num(d?.size) ?? 1, turn = num(d?.turn) ?? 0, bag = mode === "le-territoire-partage" && mine !== null ? (w as P.PartageView).bag[mine]! : null, c = mode === "la-conquete-chronometree" ? (w as P.ChronometreeView) : null, t = w as P.PartageView, left = c && v.me !== null ? c.left[v.me]! : 0;
        return <>{c && v.me !== null ? <div className="dalle nuit flex items-center gap-3 px-4 py-2.5"><svg viewBox="0 0 24 34" className="w-6 shrink-0" aria-hidden><path d="M3 2H21V5C21 11 14 14 14 17S21 23 21 29V32H3V29C3 23 10 20 10 17S3 11 3 5Z" fill="#f2b632" /></svg><p className="leading-tight"><b>{a.sand(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`)}</b><span className="block text-sm">{a.sandHint}</span></p></div> : null}
          {can ? <><Rangee label={bag ? a.piece : a.size} cols="grid-cols-3 max-sm:[&_small]:hidden" list={[1, 2, 3].map((n) => ({ key: String(n), title: a.sizes[n - 1]!, note: bag && n > 1 ? a.left(bag[n - 2]!) : a.sizeHints[n - 1]!, icon: <Piece size={n} turn={n === size ? turn : 0} />, on: size === n, off: !!bag && n > 1 && bag[n - 2]! <= 0, pick: () => touch({ size: n }) }))} />
            {size > 1 ? <button type="button" className="galet sombre petit" onClick={() => touch({ turn: (turn + 1) % 4, exact: true })}>{a.turn}</button> : null}{at !== null && !tient(w, at, size, turn) ? <p role="status" className="font-bold text-[var(--color-laterite-700)]">{a.noFit}</p> : null}</> : null}
          {bag && mine !== null ? <Mot>{a.main(t.main[mine]!.length)} {t.joined[mine] ? a.joined : a.apart}</Mot> : null}</>;
      }
      case "le-duel-des-strateges": { const k = w as P.DuelView, act = d?.act ?? "poser", others = k.tables.filter((_, i) => i !== k.table), name = (i: number) => (i === v.me ? p.play.you : v.seats[i]!.short); return <>{can ? <><Rangee label={a.gesture} cols="grid-cols-3" list={P.GESTES.map((g) => ({ key: g, title: a.gestures[g]![0], note: g === "contrer" && !k.ready ? a.rest : a.gestures[g]![1], on: act === g, off: g === "contrer" && !k.ready, pick: () => touch({ act: g }) }))} />{act === "relier" ? <Mot>{a.lowOnly(k.link)} {at !== null && num(d?.to) === null ? a.second : ""}</Mot> : null}</> : null}{others.length ? <details><summary className="lien cursor-pointer">{a.duels}</summary><ul className="space-y-0.5">{others.map((t) => <li key={t.a} className="flex justify-between gap-3"><span>{a.versus(name(t.a), name(t.b))}</span><b className="tabular-nums">{t.score[0]} - {t.score[1]}</b></li>)}</ul></details> : null}</>; }
      case "la-grande-carte": { const m = w as P.CarteView; return mine === null ? null : <Mot>{a.cut(w.own.filter((o, i) => o === mine && !m.linked[i]).length)}</Mot>; }
      case "les-zones-speciales": { const z = w as P.ZonesView; return <>{z.bridge ? <p className="rounded-lg bg-[var(--color-soleil-100)] px-3 py-2 font-bold">{a.bridge}</p> : null}<details><summary className="lien cursor-pointer">{a.powers}</summary><ul className="mt-1 grid gap-2 sm:grid-cols-2">{P.POUVOIRS.map((x) => <li key={x} className="flex items-start gap-2.5"><Signe p={x} className="w-9 shrink-0" /><span className="text-sm leading-snug"><b className="block text-base">{p.powers[x]![0]}</b>{p.powers[x]![1]}</span></li>)}</ul></details></>; }
      case "la-reconstruction": { const c = w as P.ReconstructionView; return <><p className="taille text-xl">{a.todo(c.need, w.rounds - w.round + 1)}</p><div className="h-3 overflow-hidden rounded-full bg-[#dcc597] shadow-[inset_0_2px_4px_rgb(84_50_31/0.4)]"><div className="h-full bg-[var(--or)]" style={{ width: `${Math.round((w.scores[0]! / Math.max(1, c.goal)) * 100)}%` }} /></div><Mot>{a.team}{c.rise !== null ? ` ${a.tide(c.rise)}` : ""}</Mot></>; }
      case "le-defi-du-maitre": { const m = w as P.MaitreView; return <><Mot>{a.grade(m.grade, P.GRADES)}</Mot>{m.eyes.length && !(!can && last) ? <p className="font-bold">{m.sure ? a.eye(K(m.eyes[0]!)) : a.eyes(m.eyes.map(K).join(lang === "en" ? " and " : " et "))}</p> : null}</>; }
      case "la-guerre-des-frontieres": {
        const f = w as P.FrontieresView, hand = num(d?.hand), sides = w.scores.map((_, c) => c).filter((c) => c !== mine), tie = (c: number) => f.pacts.find((x) => (x.a === c && x.b === mine) || (x.b === c && x.a === mine)), asks = (c: number) => f.hands.some((h) => h.from === c && h.to === mine);
        if (mine === null) return null;
        return <>{can ? <Rangee label={a.hand} cols="grid-cols-2" list={[{ key: "rien", title: a.noHand, on: hand === null, pick: () => touch({ hand: null }) }, ...sides.map((c) => { const t = tie(c); return { key: String(c), title: p.stones[c]!, note: t ? a.bound(t.left) : asks(c) ? a.offered : undefined, icon: <Pierre c={c} k={c} className="w-7 shrink-0" />, on: hand === c, off: !!t, pick: () => touch({ hand: c }) }; })]} /> : null}<p className="text-sm">{a.pactHint}</p></>;
      }
      case "le-plateau-vivant": { const l = w as P.VivantView; return <>{can ? <div className="rounded-lg bg-[var(--color-soleil-100)] px-3 py-2"><p className="font-bold">{a.nextMove}</p>{l.next.map((m, i) => <p key={i} className="leading-snug">{m.k === "tour" ? a.spin(K(m.y * w.carte.w + m.x), m.n, m.d) : m.k === "ligne" ? a.slide.ligne(m.i + 1, m.d) : a.slide.colonne("ABCDEFGHIJKLMNOP"[m.i]!, m.d)}</p>)}</div> : null}{mine === null ? null : <Mot>{a.chain(l.chain[mine]!.length)}</Mot>}</>; }
      default: return null;
    }
  };

  const b = at === null ? null : brief(at), open = mode === "le-duel-des-strateges" && d?.act === "relier" ? w.open.filter((i) => reliable(w as P.DuelView, i)) : w.open, pair = num(d?.to);
  return (
    <div className="space-y-4">
      {cup ? <div><p className="taille text-lg">{a.leg(cup.leg + 1, cup.legs.length)}{p.colon}{p.names[mode]}</p><ol aria-label={a.legs} className="mt-1.5 flex gap-1.5">{cup.legs.map((m, i) => <li key={i} className={cn("h-2.5 flex-1 rounded-full", i < cup.leg ? "bg-[var(--brun)]" : i === cup.leg ? "bg-[var(--or)]" : "bg-[#d3b67e]")}><span className="sr-only">{p.names[m]}</span></li>)}</ol><p className="mt-1.5 leading-snug">{p.modes[mode]?.steps[0]} {p.modes[mode]?.steps[1]}</p>{cup.last && cup.times > 1 ? <p className="mt-1 font-bold">{a.double(cup.times)}</p> : null}</div> : null}
      {can ? <div key={at ?? "rien"} className="dalle tombe px-4 py-3">{at === null ? <p className="taille text-lg">{a.tap}</p> : <>
        <p className="taille text-xl">{pair === null ? a.cell(K(at)) : `${a.cell(K(at))} + ${K(pair)}`}</p><p className="leading-snug">{b ? <><b>{b.sub}</b>{b.topic ? `${p.colon}${b.topic}` : ""}</> : a.hidden}</p>{facts(at).length ? <ul className="mt-1 list-disc pl-5 leading-snug">{facts(at).map((x) => <li key={x}>{x}</li>)}</ul> : null}</>}</div> : null}
      {extra()}
      {can && open.length ? <label className="block"><span className="mb-1 block text-sm font-bold">{a.list}</span><select className="creux" value={at ?? ""} onChange={(e) => { if (e.target.value !== "") touch(mode === "le-duel-des-strateges" ? { cell: Number(e.target.value) } : { at: Number(e.target.value) }); }}><option value="">{a.none}</option>{open.map((i) => <option key={i} value={i}>{label(i)}</option>)}</select></label> : null}
    </div>
  );
}
