"use client";
import type { ReactNode } from "react";
import type { EnergieView, ExpeditionView, InventionsView, LaboratoireView, RenaissanceView, RessourcesView } from "@p2/pedagogy/client";
import type { Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { useLocale } from "@/i18n/client";
import { useE } from "@/i18n/etincelle-client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Objet } from "./art";
import { cap } from "./mots";
import { dec, watt } from "./narration";

export type Draft = Record<string, unknown> | null;
const full = (x: number[]) => x.reduce((a, b) => a + b, 0);
/** Ce que la scène a touché, complété par ce qui était déjà choisi. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (v.mode === "la-grande-expedition" && "ajoute" in c) { const w = v.world as ExpeditionView, bag = [...((old?.sac as number[] | undefined) ?? [0, 0, 0, 0])]; if (full(bag) < w.bagMax) bag[c.ajoute as number]!++; return { sac: bag }; }
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  return "sac" in d ? full(d.sac as number[]) === (v.world as ExpeditionView).bagMax : true;
}
/** Le choix de départ : rien, sauf pour le sac, où les vivres du chemin sont déjà posés. */
export function forced(v: MatchView): Draft {
  if (!v.world || v.mode !== "la-grande-expedition") return null;
  const w = v.world as ExpeditionView; return w.packing ? { sac: [Math.min(w.steps, w.bagMax), 0, 0, 0] } : null;
}

type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: ObjetKey };
function Keys({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label?: string }) {
  return (
    <div>{label ? <p className="mb-1.5 text-sm font-bold text-encre-2">{label}</p> : null}
      <div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
        {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="e-touche">{o.icon ? <Objet k={o.icon} className="w-9 shrink-0" /> : null}<span className="min-w-0">{o.label}{o.note ? <span className="block text-xs leading-tight font-normal">{o.note}</span> : null}</span></button>)}
      </div></div>
  );
}
/** Ce que l'on s'apprête à faire : le geste, la leçon demandée, et ce que ça change. */
const Detail = ({ icon, title, sub, children }: { icon?: ObjetKey; title: string; sub?: string; children?: ReactNode }) => (
  <div key={title} className="e-dalle e-leve flex min-h-[5.2rem] items-center gap-3 px-4 py-2.5">{icon ? <Objet k={icon} className="w-14 shrink-0" /> : null}<div className="min-w-0"><p className="e-titre text-xl">{title}</p>{sub ? <p className="leading-snug font-bold text-[var(--cobalt)]">{sub}</p> : null}{children ? <p className="text-sm leading-snug">{children}</p> : null}</div></div>
);
const MAT: ObjetKey[] = ["bois", "pierre", "argile"], WORK: ObjetKey[] = ["foyer", "abri", "outils", "four", "phare"], KIND: ObjetKey[] = ["bois", "cuivre", "charbon", "sel", "etincelite"], BAG: ObjetKey[] = ["vivres", "cordes", "lampes", "remedes"], LIEU: ObjetKey[] = ["plaine", "foret", "gorge", "grotte", "marais", "region"], SRC: ObjetKey[] = ["moulin", "miroirs", "barrage", "centrale"], TOWN: ObjetKey[] = ["marche", "ateliers", "maisons", "ecole", "puits", "hopital"], MECH: ObjetKey[] = ["levier", "engrenage", "vapeur"];
/** Rang et place d'un terrain, pour le nommer sans voir la carte. */
const spot = (i: number) => { let k = i, row = 0; for (const n of [3, 4, 5, 4, 3]) { if (k < n) break; k -= n; row++; } return [row + 1, k + 1] as const; };

/** Le panneau de choix : ce que le joueur a visé dans la scène, ses autres possibilités, et la même chose au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useE(), lang = useLocale(), a = t.act, brief = (code: string) => (code ? shortSubject(code, v.subjects[code] ?? code, lang) : ""), sub = (x: { subject: string; topic: string }) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", ");
  const tap = <p className="e-dalle flex min-h-[5.2rem] items-center px-4 py-2.5 leading-snug font-bold">{t.play.tap}</p>;
  switch (v.mode) {
    case "la-renaissance": {
      const w = v.world as RenaissanceView, at = typeof d?.va === "number" ? d.va : null, now = w.works[w.now]!;
      return <>{at !== null ? <Detail icon={MAT[at]} title={cap(a.fetch(t.matieres[at]!))} sub={sub(w.places[at]!)}>{a.fetchHint(w.harvest)}</Detail> : d?.batir ? <Detail icon={WORK[w.now]} title={a.build(t.works[w.now]!)} sub={sub(now)}>{a.buildHint} {t.workGift[w.now]}</Detail> : d?.souffler ? <Detail icon="foyer" title={a.blow}>{a.blowHint}</Detail> : tap}
        <p className="text-sm leading-snug"><b>{a.next}{t.colon}{t.works[w.now]}.</b> {t.workGift[w.now]} {a.labour(dec(t, now.labour), now.need)}.</p>
        <Keys label={t.play.list} set={set} list={[...w.places.map((p, i): Opt => ({ key: String(i), icon: MAT[i], label: cap(t.matieres[i]!), note: `${brief(p.subject)}, ${w.stock[i]}/${now.cost[i]}`, on: at === i, choice: { va: i } })), { key: "s", icon: "foyer", label: a.blow, on: !!d?.souffler, choice: { souffler: true } }, { key: "b", icon: WORK[w.now], label: a.build(t.works[w.now]!), note: w.ready ? brief(now.subject) : a.lack, on: !!d?.batir, choice: { batir: true }, off: !w.ready }]} /></>;
    }
    case "le-laboratoire": {
      const w = v.world as LaboratoireView, m = w.mine!, at = typeof d?.pose === "number" ? d.pose : null, g = (c: number) => t.gestes[w.cards[c]!.key]!, short = at !== null && m.known.some(([x, y]) => y === at && !m.placed.includes(x));
      return <>{at !== null ? <Detail icon="mortier" title={g(at)} sub={sub(w.cards[at]!)}>{short ? <b className="text-piment-700">{a.warn}</b> : null}</Detail> : d?.lire ? <Detail icon="carnet" title={a.read}>{a.readHint}</Detail> : tap}
        <Keys label={t.play.list} set={set} list={[...w.cards.map((c, i): Opt => ({ key: c.key, label: m.placed.includes(i) ? `${m.placed.indexOf(i) + 1}. ${g(i)}` : g(i), note: m.placed.includes(i) ? a.posed : brief(c.subject), on: at === i, choice: { pose: i }, off: m.placed.includes(i) })), { key: "lire", icon: "carnet", label: a.read, note: m.full ? a.readAll : undefined, on: !!d?.lire, choice: { lire: true }, off: m.full }]} />
        {m.known.length ? <div><p className="text-sm font-bold text-encre-2">{a.known}</p><ul className="mt-1 space-y-0.5 text-sm">{m.known.map(([x, y]) => <li key={`${x}-${y}`} className={m.placed.includes(x) ? "text-encre-3 line-through" : ""}>{a.before(g(x), g(y))}</li>)}</ul></div> : null}</>;
    }
    case "la-course-aux-ressources": {
      const w = v.world as RessourcesView, at = typeof d?.at === "number" ? d.at : null, h = at === null ? null : w.hexes[at]!, me = w.villages[w.mine ?? 0]!, from = me.stock.slice(0, 4).indexOf(Math.max(...me.stock.slice(0, 4))), owners = h && w.mine !== null && !h.flags.includes(w.mine) ? h.flags : [];
      return <>{h ? <Detail icon={KIND[h.kind]} title={a.dig(t.kinds[h.kind]!)} sub={sub(w.kinds[h.kind]!)}>{a.left(h.qty)}. {h.kind === 4 ? a.rare : ""} {owners.map((o) => a.toll(t.villages[o]!)).join(" ")}</Detail> : typeof d?.troc === "number" ? <Detail icon={KIND[d.troc]} title={a.swap(t.kinds[from]!, t.kinds[d.troc]!)}>{a.swapHint}</Detail> : tap}
        <p className="text-sm leading-snug"><b>{t.villages[w.mine ?? 0]}{t.colon}</b>{me.stock.map((n, k) => `${n} ${t.kinds[k]}`).join(", ")}. {a.lots(me.lots)}.</p>
        <Keys label={t.play.list} set={set} list={w.reach.map((i): Opt => { const x = w.hexes[i]!, [r, c] = spot(i); return { key: String(i), icon: KIND[x.kind], label: `${cap(t.kinds[x.kind]!)} (${x.qty})`, note: `${brief(w.kinds[x.kind]!.subject)}, ${a.where(r, c)}`, on: at === i, choice: { at: i } }; })} />
        {w.troc.length ? <Keys label={a.swapHint} set={set} list={w.troc.map((k): Opt => ({ key: `t${k}`, icon: KIND[k], label: a.swap(t.kinds[from]!, t.kinds[k]!), on: d?.troc === k, choice: { troc: k } }))} /> : null}</>;
    }
    case "la-grande-expedition": {
      const w = v.world as ExpeditionView;
      if (w.packing) {
        const bag = (d?.sac as number[] | undefined) ?? [0, 0, 0, 0], n = full(bag), step = (i: number, k: number) => { const next = [...bag]; next[i]! += k; set({ sac: next }); };
        return <><Detail icon="sac" title={a.pack} sub={a.packHint(n, w.bagMax)}>{n === w.bagMax ? a.packFull : null}</Detail>
          <ul className="space-y-2">{t.sac.map((x, i) => <li key={x} className="flex items-center gap-3 border-2 border-[var(--basalte)] bg-white px-2 py-1"><Objet k={BAG[i]!} className="w-10 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{cap(x)}<span className="block text-xs font-normal">{t.sacUse[i]}</span></span>
            <button type="button" className="e-touche !size-12 justify-center !p-0 text-2xl" disabled={!bag[i]} aria-label={a.remove(a.one[i]!)} onClick={() => step(i, -1)}>−</button><span className="e-titre w-7 text-center text-2xl tabular-nums" aria-live="polite">{bag[i]}</span><button type="button" className="e-touche !size-12 justify-center !p-0 text-2xl" disabled={n >= w.bagMax} aria-label={a.add(a.one[i]!)} onClick={() => step(i, 1)}>+</button></li>)}</ul></>;
      }
      const m = w.mine!, col = w.walkers[v.me!]!.at + 1, vers = typeof d?.vers === "number" ? d.vers : null, node = vers === null ? null : w.map[col]![vers]!, need = (k: number | null) => (k === 2 || k === 3 || k === 4 ? k - 1 : null), gear = node ? need(node.kind) : null;
      return <>{node ? <Detail icon={node.kind === null ? undefined : LIEU[node.kind]} title={node.kind === null ? a.fog : a.go(t.lieux[node.kind]!)} sub={node.topic ? sub(node) : undefined}>{node.worth ? `${a.worth(node.worth)}. ` : null}{gear === null ? null : m.bag[gear] ? a.tool(a.one[gear]!) : a.noTool(a.one[gear]!)}</Detail> : d?.cueillir ? <Detail icon="vivres" title={a.pick}>{a.pickHint(w.forage)}</Detail> : tap}
        <p className="text-sm leading-snug"><b>{a.pack}{t.colon}</b>{m.bag.map((n, i) => `${n} ${t.sac[i]}`).join(", ")}.</p>
        <Keys label={t.play.list} set={set} list={[...m.exits.map((r): Opt => { const x = w.map[col]![r]!; return { key: String(r), icon: x.kind === null ? undefined : LIEU[x.kind], label: x.kind === null ? a.fog : cap(t.lieux[x.kind]!), note: [m.exits.length > 1 || w.map[col]!.length > 1 ? a.way[r] : "", brief(x.subject)].filter(Boolean).join(", "), on: vers === r, choice: { vers: r } }; }), { key: "c", icon: "vivres", label: a.pick, on: !!d?.cueillir, choice: { cueillir: true } }]} /></>;
    }
    case "la-crise-energetique": {
      const w = v.world as EnergieView, s = typeof d?.source === "number" ? d.source : null, q = typeof d?.eco === "number" ? d.eco : null;
      return <>{s !== null ? <Detail icon={SRC[s]} title={a.run(t.sources[s]!)} sub={sub(w.sources[s]!)}>{a.gives(watt(w.sources[s]!.out))}.</Detail> : q !== null ? <Detail icon={TOWN[q]} title={a.save(t.quartiers[q]!)} sub={sub(w.quarters[q]!)}>{a.saveHint(watt(w.quarters[q]!.need))}</Detail> : tap}
        <Keys label={`${a.sourceTitle}. ${w.next === null ? t.cieux[w.sky] : a.sky(t.cieux[w.sky]!, low(t.cieux[w.next]!))}.`} set={set} list={w.sources.map((x, i): Opt => ({ key: String(i), icon: SRC[i], label: cap(t.sources[i]!), note: x.closed ? (i === 3 ? a.smoky : a.dry) : `${brief(x.subject)}, +${watt(x.out)}`, on: s === i, choice: { source: i }, off: x.closed }))} />
        <Keys label={a.saveTitle} set={set} list={w.quarters.map((x, i): Opt => ({ key: `q${i}`, icon: TOWN[i], label: cap(t.quartiers[i]!), note: `${brief(x.subject)}, ${watt(x.need)}`, on: q === i, choice: { eco: i } }))} /></>;
    }
    case "la-guerre-des-inventions": {
      const w = v.world as InventionsView, me = v.seats[v.me!]!.team, m = typeof d?.monter === "number" ? d.monter : null, l = typeof d?.lancer === "number" ? d.lancer : null, levels = w.machines[me]!.levels, foe = w.machines[1 - me]!.levels;
      return <>{m !== null ? <Detail icon={MECH[m]} title={a.raise(t.mechs[m]!)} sub={sub(w.mechs[m]!)}>{t.beat[m]}</Detail> : l !== null ? <Detail icon={MECH[l]} title={a.launch(t.mechs[l]!)} sub={sub(w.mechs[l]!)}>{a.hard} {t.beat[l]} {w.force ? a.force(w.force[l]!) : null}</Detail> : d?.parer ? <Detail icon="blindage" title={a.parry} sub={sub(w.shield)}>{a.parryHint}</Detail> : tap}
        <Keys label={t.play.list} set={set} list={[...t.mechs.map((x, i): Opt => ({ key: String(i), icon: MECH[i], label: cap(x), note: `${brief(w.mechs[i]!.subject)}, ${low(a.level(dec(t, levels[i]!)))}`, on: (w.duel ? l : m) === i, choice: w.duel ? { lancer: i } : { monter: i } })), ...(w.duel ? [{ key: "p", icon: "blindage" as const, label: a.parry, note: brief(w.shield.subject), on: !!d?.parer, choice: { parer: true } }] : [])]} />
        <p className="text-sm leading-snug"><b>{t.lobby.team[1 - me]}{t.colon}</b>{t.mechs.map((x, i) => `${x} ${dec(t, foe[i]!)}`).join(", ")}.</p></>;
    }
    default: return null;
  }
}
const low = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
