"use client";
import type { ReactNode } from "react";
import { sceaux } from "@p2/pedagogy/client";
import type { AcademieText } from "@/i18n/univers-academie";
import { useA } from "@/i18n/univers-academie-client";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art, FORME, FOUDRE, GESTE, LOI, LUMIERE, T, lignes, objet, sceauSvg, traceSvg } from "./art";

export type Draft = Record<string, unknown> | null;
const { N, answerTo, effect } = sceaux;

/** Ce que la scène a touché, complété par ce qui était déjà choisi. */
export function merge(v: MatchView, old: Draft, touch: unknown): Draft {
  const c = touch as Record<string, unknown>;
  if (v.mode === "techniques-maudites") return { tech: -1, ...old, ...c };
  if (v.mode === "domaine-absolu") return { act: "frapper", ...old, ...c };
  if (v.mode === "combat-des-fleaux" && "at" in c && !("how" in c)) return { how: old?.at === c.at ? old?.how : "frappe", ...c };
  if (v.mode === "la-nuit-des-breches") return { how: "coudre", ...old, ...c };
  return c;
}
export function complete(v: MatchView, d: Draft): boolean {
  if (!d) return false;
  switch (v.mode) {
    case "techniques-maudites": return typeof d.on === "number" && typeof d.tech === "number";
    case "domaine-absolu": return typeof d.at === "number" && (d.act !== "ouvrir" || typeof d.law === "string");
    case "combat-des-fleaux": case "la-nuit-des-breches": return typeof d.at === "number" && typeof d.how === "string";
    default: return true;
  }
}
/** Choix imposé : rien à toucher, il reste à le lancer. */
export function forced(v: MatchView): Draft {
  if (v.mode !== "techniques-maudites" || !v.world || v.me === null) return null;
  // un seul adversaire : il est déjà visé
  return v.seats.length === 2 ? { tech: -1, on: 1 - v.me } : null;
}

type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icon?: string; c?: string; tag?: string };
/** Des lignes à toucher, chacune avec son dessin. */
function Lignes({ list, set, label, two }: { list: Opt[]; set: (d: Draft) => void; label?: string; two?: boolean }) {
  return (
    <div role="group" aria-label={label}>{label ? <p className="doux mb-1.5 text-sm" aria-hidden>{label}</p> : null}
      <div className={cn("grid gap-2", two && "grid-cols-2")}>
        {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="choix" style={o.c ? ({ "--c": o.c } as React.CSSProperties) : undefined}>
          {o.icon ? <Art svg={o.icon} className="w-10 shrink-0" /> : <i aria-hidden className="anneau" />}<span className="min-w-0 flex-1"><span className="font-semibold">{o.label}</span>{o.note ? <span className="doux block text-[0.82rem]">{o.note}</span> : null}</span>{o.tag ? <span className="shrink-0 text-sm font-semibold text-[var(--aube)]">{o.tag}</span> : null}</button>)}
      </div>
    </div>
  );
}
/** Des galets courts, pour désigner quelqu'un ou une stèle. */
function Grains({ list, set, label }: { list: Opt[]; set: (d: Draft) => void; label: string }) {
  return <div role="group" aria-label={label}><p className="doux mb-1.5 text-sm" aria-hidden>{label}</p><div className="flex flex-wrap gap-2">{list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className="grain disabled:opacity-40">{o.label}{o.note ? <span className="ml-1.5 text-sm font-normal opacity-80">{o.note}</span> : null}</button>)}</div></div>;
}
const Detail = ({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) => <div key={title} className="leve min-h-[4.9rem]"><p className="ample text-[1.45rem]">{title}</p>{sub ? <p className="mt-1 text-[0.95rem] leading-snug text-[var(--aube)]">{sub}</p> : null}{children ? <p className="doux mt-0.5 text-[0.95rem] leading-snug">{children}</p> : null}</div>;
const cadreIcone = (d: string, c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-22 -22 144 144"><circle cx="50" cy="50" r="68" fill="#061a1d" stroke="${c}" stroke-width="4"/><path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const OEIL = "M12 50C30 24 70 24 88 50 70 76 30 76 12 50ZM50 38C58 38 62 44 62 50S58 62 50 62 38 56 38 50 42 38 50 38Z";

/** Le panneau de choix : ce que le joueur a visé dans la scène, ses autres actions, et la même chose au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useA(), lang = useLocale(), a = t.act, brief = (code: string) => shortSubject(code, v.subjects[code] ?? code, lang), sub = (x: { subject: string; topic: string }) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short);
  const none = <p className="doux min-h-[4.9rem] leading-snug">{t.play.tap}</p>;
  switch (v.mode) {
    case "exorcisme": {
      const w = v.world as sceaux.ExorcismeView, at = typeof d?.seal === "number" ? d.seal : null, sure = w.possible.length === 1 ? w.possible[0]! : null, good = (k: number) => w.possible.some((n) => effect(k, n) === 2), sense = (k: number) => (sure !== null ? (effect(k, sure) === 2 ? a.right : effect(k, sure) === 0.5 ? a.eats : a.wrong) : good(k) ? a.maybe : a.wrong);
      return <><Indices w={w} t={t} />
        {at !== null ? <Detail title={a.seal(t.seals[at]!)} sub={sub(w.seals[at]!)}>{sense(at)} {a.beats(t.seals[(at + N - 1) % N]!, t.seals[(at + 1) % N]!)}</Detail> : d?.read ? <Detail title={a.read}>{a.readHint}</Detail> : none}
        <Lignes set={set} label={t.play.list} list={[...w.seals.map((s, k): Opt => ({ key: String(k), label: t.seals[k]!, note: brief(s.subject), icon: sceauSvg(k, at === k), c: LUMIERE[k], on: at === k, choice: { seal: k } })), { key: "lire", label: a.read, note: w.hidden ? undefined : a.readDone, icon: cadreIcone(OEIL, T.porcelaine), c: T.porcelaine, on: !!d?.read, choice: { read: true }, off: !w.hidden }]} two /></>;
    }
    case "tournoi-des-ecoles": {
      const w = v.world as sceaux.TournoiView;
      if (w.phase === "groupe") {
        const x = w.trials[w.now]!, k = a.trials[x.kind]!, act = d?.act as string | undefined;
        return <><Detail title={k[0]} sub={sub(x)}>{k[1]}</Detail>
          <Lignes set={set} list={[{ key: "elan", label: a.elan, note: a.elanHint, on: act === "elan", choice: { act: "elan" }, tag: "2" }, { key: "appui", label: a.appui, note: a.appuiHint, on: act === "appui", choice: { act: "appui" }, tag: "1" }]} /></>;
      }
      const at = typeof d?.seal === "number" ? d.seal : null, duel = w.mine === null ? null : w.duels[w.mine]!, foe = duel && v.me !== null ? (duel.a === v.me ? duel.b : duel.a) : null, hot = v.me === null ? null : w.heat[v.me], foeHot = foe === null ? null : w.heat[foe];
      return <>{foe === null ? null : <p className="font-semibold">{a.foe(name(foe))}{foeHot === null || foeHot === undefined ? null : <span className="doux block text-sm font-normal">{a.foeHot(name(foe), t.seals[foeHot]!.toLowerCase())}</span>}</p>}
        {at !== null ? <Detail title={a.seal(t.seals[at]!)} sub={sub(w.seals[at]!)}>{a.beats(t.seals[(at + N - 1) % N]!, t.seals[(at + 1) % N]!)}</Detail> : none}
        <Lignes set={set} two label={t.play.list} list={w.seals.map((s, k): Opt => ({ key: String(k), label: t.seals[k]!, note: hot === k ? a.hot : brief(s.subject), icon: sceauSvg(k, at === k), c: LUMIERE[k], on: at === k, choice: { seal: k }, off: hot === k }))} /></>;
    }
    case "missions-d-exorcisme": {
      const w = v.world as sceaux.MissionsView, at = typeof d?.at === "number" ? w.places[d.at]! : null, mine = v.me === null ? null : w.agents[v.me]!, full = !!mine && mine.breath >= mine.breathMax && w.places.some((p) => p.open && p.allowed);
      return <>{at ? <Detail title={cap(a.places[d!.at as number]!)} sub={sub(at)}>{a.knots(at.knots)}. {a.wait(at.wait)}</Detail> : d?.rest ? <Detail title={a.rest}>{a.restHint}</Detail> : none}
        <Lignes set={set} label={w.rank === null ? t.play.list : a.yourRank(w.rank)} list={[...w.places.flatMap((p, k): Opt[] => (p.open ? [{ key: String(k), label: cap(a.places[k]!), note: p.allowed ? `${brief(p.subject)}, ${a.knots(p.knots)}` : a.danger, on: d?.at === k, choice: { at: k }, off: !p.allowed, c: [LUMIERE[2], T.citron, LUMIERE[1], T.orchidee][p.rank - 1], tag: a.rank(p.rank) }] : [])), { key: "repos", label: a.rest, note: full ? a.restFull : undefined, on: !!d?.rest, choice: { rest: true }, off: full, c: LUMIERE[0] }]} /></>;
    }
    case "techniques-maudites": {
      const w = v.world as sceaux.TechniquesView, me = w.agents[v.me ?? 0]!, tech = typeof d?.tech === "number" ? d.tech : null, on = typeof d?.on === "number" ? d.on : null, chosen = tech !== null && tech >= 0 ? me.techs[tech]! : null, keep = on === null ? {} : { on };
      return <>{chosen ? <Detail title={a.techs[chosen.id]![0]} sub={sub(chosen)}>{a.techs[chosen.id]![1]}</Detail> : tech === -1 ? <Detail title={a.simple}>{a.simpleHint}</Detail> : none}
        <Lignes set={set} label={a.tech} list={[...me.techs.map((x, k): Opt => ({ key: x.id, label: a.techs[x.id]![0], note: x.ready ? a.techs[x.id]![1] : me.bound ? a.bound : a.cold, icon: cadreIcone(GESTE[x.id]!, T.orchidee), c: "#ef7fb8", on: tech === k, choice: { ...keep, tech: k }, off: !x.ready, tag: a.force(x.force) })), { key: "frappe", label: a.simple, note: a.simpleHint, icon: cadreIcone(GESTE.frappe!, T.brume), on: tech === -1, choice: { ...keep, tech: -1 }, tag: a.force(w.strike) }]} />
        <Grains label={a.target} set={set} list={w.agents.flatMap((x, i): Opt[] => (i === v.me ? [] : [{ key: String(i), label: name(i), note: x.out ? a.down : a.life(x.life), on: on === i, choice: { tech: tech ?? -1, on: i }, off: x.out && w.agents.some((y, k) => k !== v.me && !y.out) }]))} /></>;
    }
    case "domaine-absolu": {
      const w = v.world as sceaux.DomaineView, act = d?.act as string | undefined, at = typeof d?.at === "number" ? d.at : null, dom = w.domain, own = dom?.owner === v.me, law = d?.law as string | undefined, keep = at === null ? {} : { at }, hold = v.me === null ? 0 : w.agents[v.me]!.hold;
      return <>{dom ? <div className="flex items-center gap-3 rounded-3xl bg-[rgb(6_26_29/0.55)] py-2 pr-4 pl-2"><Art svg={cadreIcone(LOI[dom.law]!, T.citron)} className="w-12 shrink-0" /><p className="text-sm leading-snug"><b className="text-base">{a.laws[dom.law]![0]}</b>, {own ? a.lawMine.toLowerCase() : a.lawOf(name(dom.owner)).toLowerCase()}{v.variant === "sans-fin" ? "" : `, ${a.roundsLeft(dom.left)}`}.<span className="doux block">{a.laws[dom.law]![1]}{dom.law === "unique" ? ` (${brief(w.topics[dom.topic]!.subject)})` : ""}</span></p></div> : null}
        {act === "ouvrir" ? <Detail title={law ? a.laws[law]![0] : a.openIt} sub={at === null ? undefined : sub(w.topics[at]!)}>{law ? a.laws[law]![1] : a.openHint}</Detail> : act ? <Detail title={act === "puiser" ? a.draw : act === "briser" ? a.breakIt : a.strike} sub={at === null ? undefined : sub(w.topics[at]!)}>{act === "puiser" ? a.drawHint : act === "briser" ? a.breakHint(dom?.walls ?? 0) : a.strikeHint}</Detail> : none}
        <Lignes two set={set} list={[{ key: "frapper", label: a.strike, on: act === "frapper", choice: { act: "frapper", ...keep } }, { key: "puiser", label: a.draw, on: act === "puiser", choice: { act: "puiser", ...keep } }, ...(dom && !own ? [{ key: "briser", label: a.breakIt, on: act === "briser", choice: { act: "briser", ...keep }, c: T.corail }] : []), { key: "ouvrir", label: a.openIt, note: w.full ? undefined : a.holdLeft(w.holdMax - hold), on: act === "ouvrir", choice: { act: "ouvrir", ...keep, ...(law ? { law } : {}) }, off: !w.full, c: LUMIERE[4] }]} />
        {act === "ouvrir" ? <Lignes label={a.law} set={set} list={w.laws.map((l) => ({ key: l, label: a.laws[l]![0], note: a.laws[l]![1], icon: cadreIcone(LOI[l]!, LUMIERE[4]), c: LUMIERE[4], on: law === l, choice: { ...d, law: l } }))} /> : null}
        <Grains label={a.stele} set={set} list={w.topics.map((x, k) => ({ key: String(k), label: brief(x.subject), note: dom?.law === "unique" && dom.topic === k ? "x2" : undefined, on: at === k, choice: { act: "frapper", ...d, at: k } }))} /></>;
    }
    case "combat-des-fleaux": {
      const w = v.world as sceaux.CombatView, at = typeof d?.at === "number" ? d.at : null, foe = at === null ? null : w.foes[at]!, how = d?.how as string | undefined;
      return <>{foe ? <Detail title={how === "barre" ? a.bar : a.jobs[foe.job]![0]} sub={how === "barre" ? undefined : sub(foe)}>{how === "barre" ? a.barHint(w.need) : a.jobs[foe.job]![1]}</Detail> : none}
        <Lignes set={set} label={t.play.list} list={w.foes.flatMap((f, k): Opt[] => [{ key: `f${k}`, label: a.jobs[f.job]![0], note: f.down ? a.fell : `${brief(f.subject)}. ${a.jobs[f.job]![1]}`, on: at === k && how === "frappe", choice: { at: k, how: "frappe" }, off: f.down, tag: f.down ? undefined : `${f.hp}`, c: "#ef7fb8" }, ...(f.job === "belier" && !f.down ? [{ key: "barre", label: a.bar, note: a.barHint(w.need), on: at === k && how === "barre", choice: { at: k, how: "barre" }, c: LUMIERE[0] }] : [])])} /></>;
    }
    case "reliques-maudites": {
      const w = v.world as sceaux.ReliquesView, on = typeof d?.take === "number" ? w.altar[d.take]! : null, own = typeof d?.purify === "number" ? w.bag[d.purify]! : typeof d?.sell === "number" ? w.bag[d.sell]! : null, weight = (id: sceaux.Relic) => sceaux.RELIC[id].mal.poids ?? 1, heavy = (id: sceaux.Relic) => w.load + weight(id) > w.loadMax;
      return <>{on ? <Detail title={a.relics[on.id]![0]} sub={sub(on)}>{a.relics[on.id]![1]} <span className="text-[#f4a9cb]">{on.known ? a.relics[on.id]![2] : a.hiddenCurse}</span></Detail> : own && d ? <Detail title={"purify" in d ? a.purify : a.sell} sub={"purify" in d ? sub(own) : undefined}>{"purify" in d ? a.purifyHint : a.sellHint(w.sell)}</Detail> : none}
        <Lignes set={set} label={`${a.altar}. ${a.hands(w.copies)}`} list={w.altar.map((x, k): Opt => ({ key: `a${k}`, label: a.relics[x.id]![0], note: heavy(x.id) ? a.full : `${brief(x.subject)}. ${a.relics[x.id]![1]}`, icon: objet(x.id), on: d?.take === k, choice: { take: k }, off: heavy(x.id), c: "#ef7fb8" }))} />
        <div><p className="doux mb-1.5 text-sm">{a.myBag}. {a.load(w.load, w.loadMax)}</p>{w.bag.length ? <ul className="space-y-2">{w.bag.map((x, k) => <li key={k} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-3xl bg-[rgb(6_26_29/0.45)] py-1.5 pr-2 pl-1.5"><Art svg={objet(x.id, x.pure)} className="w-11 shrink-0" /><span className="min-w-32 flex-1 text-sm leading-snug"><b className="text-base">{a.relics[x.id]![0]}</b><span className="doux block">{a.relics[x.id]![1]} {x.pure ? <b className="text-[var(--citron)]">{a.pure}.</b> : <span className="text-[#f4a9cb]">{a.relics[x.id]![2]}</span>}</span></span><span className="flex gap-1.5">{x.pure ? null : <button type="button" className="grain" aria-pressed={d?.purify === k} onClick={() => set({ purify: k })}>{a.purify}</button>}<button type="button" className="grain" aria-pressed={d?.sell === k} onClick={() => set({ sell: k })}>{a.sell}</button></span></li>)}</ul> : <p className="doux text-sm">{a.noBag}</p>}</div></>;
    }
    case "eclair-noir": {
      const w = v.world as sceaux.EclairView, me = w.agents[v.me ?? 0]!, act = d?.act as string | undefined, blow = act === "frapper" ? w.blows[(d!.force as number) - 1]! : null, prey = w.agents.flatMap((x, i) => (x.charged && i !== v.me ? [i] : []));
      return <><p className="text-sm font-semibold text-[var(--aube)]">{a.streakLeft(me.charged ? 0 : w.need - me.streak)}</p>
        {blow ? <Detail title={a.blow(blow.force)} sub={sub(blow)}>{me.charged ? a.bolt(blow.force * w.times) : a.blowHint(blow.force)}</Detail> : act === "tenir" ? <Detail title={a.holdOn}>{a.holdOnHint}</Detail> : act === "couper" ? <Detail title={`${a.cut}${t.colon}${name(d!.on as number)}`}>{a.cutHint}</Detail> : none}
        <Lignes set={set} label={t.play.list} list={[...w.blows.map((b): Opt => ({ key: `m${b.force}`, label: a.blow(b.force), note: brief(b.subject), icon: cadreIcone(`M50 88V${66 - b.force * 14}M34 88H66${Array.from({ length: b.force }, (_, i) => `M38 ${76 - i * 14}H62`).join("")}`, me.charged ? "#ff9ad0" : LUMIERE[1]!), on: act === "frapper" && d?.force === b.force, choice: { act: "frapper", force: b.force }, tag: String(me.charged ? b.force * w.times : b.force), c: me.charged ? "#ff9ad0" : LUMIERE[1] })), ...(me.charged ? [{ key: "tenir", label: a.holdOn, note: a.holdOnHint, on: act === "tenir", choice: { act: "tenir" }, icon: cadreIcone(FOUDRE, LUMIERE[4]!), c: LUMIERE[4] }] : []), ...prey.map((i): Opt => ({ key: `c${i}`, label: `${a.cut}${t.colon}${name(i)}`, note: a.chargedNow, icon: cadreIcone(FOUDRE, "#ff9ad0"), on: act === "couper" && d?.on === i, choice: { act: "couper", on: i }, c: "#ff9ad0" }))]} /></>;
    }
    case "transfiguration": {
      const w = v.world as sceaux.TransfigurationView, bet = d?.act === "devancer" ? (d.form as sceaux.Form) : null, tint = (f: sceaux.Form) => LUMIERE[sceaux.FORMS.indexOf(f)]!;
      return <><p><span className="ample block text-xl">{w.topic}</span><span className="text-[0.95rem] text-[var(--aube)]">{v.subjects[w.subject] ?? w.subject}. {a.cycle(w.cycle)}{w.turned ? ` ${a.turned}` : ""}</span></p>
        <ol className="flex flex-wrap items-center gap-1.5" aria-label={a.now}>{w.seen.map((f, i) => <li key={i} className={cn("flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-sm", i === w.seen.length - 1 ? "font-semibold shadow-[inset_0_0_0_1.5px_var(--porcelaine)]" : "doux")}><Art svg={cadreIcone(FORME[f]!, tint(f))} className="w-7" />{a.forms[f]}</li>)}</ol>
        {bet ? <Detail title={`${a.ahead}${t.colon}${a.forms[bet]!.toLowerCase()}`}>{a.aheadHint}</Detail> : d ? <Detail title={`${a.follow}${t.colon}${a.forms[w.form]!.toLowerCase()}`}>{a.followHint}</Detail> : none}
        <Lignes set={set} list={[{ key: "suivre", label: a.follow, note: a.forms[w.form], icon: cadreIcone(FORME[w.form]!, tint(w.form)), c: tint(w.form), on: d?.act === "suivre", choice: { act: "suivre" } }]} />
        {w.forms.length > 1 ? <Lignes two set={set} label={a.next} list={w.forms.filter((f) => f !== w.form).map((f) => ({ key: f, label: a.forms[f]!, icon: cadreIcone(FORME[f]!, tint(f)), c: tint(f), on: bet === f, choice: { act: "devancer", form: f } }))} /> : null}</>;
    }
    case "la-nuit-des-breches": {
      const w = v.world as sceaux.BrechesView, at = typeof d?.at === "number" ? d.at : null, p = at === null ? null : w.places[at]!, how = (d?.how as string | undefined) ?? "coudre", mine = v.me === null ? -1 : w.agents[v.me]!.at, far = w.places.flatMap((x, k) => (x.wide && !x.near && !x.lost ? [`${a.districts[k]} (${x.wide}/${w.drown})`] : []));
      return <>{p ? <Detail title={cap(a.districts[at!]!)} sub={how === "coudre" ? sub(p) : undefined}>{p.wide ? `${a.wide(p.wide, w.drown)}. ` : ""}{how === "barrer" ? a.blockHint : p.wide ? a.sewHint(w.need - p.done) : a.quiet}</Detail> : none}<p className="doux text-sm">{a.waveIn(w.wave)}</p>
        <div className="grid grid-cols-2 gap-2">{(["coudre", "barrer"] as const).map((k) => <button key={k} type="button" className="choix" aria-pressed={how === k && at !== null} disabled={at === null} onClick={() => set({ at, how: k })}><i aria-hidden className="anneau" /><span className="font-semibold">{k === "coudre" ? a.sew : a.block}</span></button>)}</div>
        <Lignes set={set} label={a.where} list={w.places.flatMap((x, k): Opt[] => (x.near && !x.lost ? [{ key: String(k), label: cap(a.districts[k]!), note: [k === mine ? a.here : "", brief(x.subject), x.wide ? a.wide(x.wide, w.drown) : ""].filter(Boolean).join(", "), icon: x.wide ? cadreIcone("M52 6 34 40 60 52 40 94M34 40 12 34M60 52 88 58", "#ef7fb8") : cadreIcone("M50 10 14 58H86ZM26 58V90H74V58M44 90V72H56V90", "#8fc9b8"), on: at === k, choice: { how: x.wide === 0 ? "barrer" : how, at: k }, c: x.wide ? "#ef7fb8" : undefined }] : []))} />
        {far.length ? <p className="doux text-sm">{a.tooFar}{t.colon}{far.join(", ")}.</p> : null}</>;
    }
    default: return null;
  }
}
const cap = (s: string) => s.replace(/^\S/, (c) => c.toUpperCase());

/** Le carnet de l'enquête : signes vus, natures encore possibles. */
function Indices({ w, t }: { w: sceaux.ExorcismeView; t: AcademieText }) {
  const a = t.act;
  return (
    <div className="flex flex-wrap items-start gap-x-7 gap-y-2">
      <div><p className="doux text-sm">{a.signsSeen}</p><p className="mt-1 flex gap-2">{w.signs.map((k) => <span key={k} className="pose flex w-14 flex-col items-center text-xs"><Art svg={cadreIcone(TRACE_D(k), T.aube)} className="w-11" />{t.signs[k]}</span>)}{Array.from({ length: w.hidden }, (_, i) => <span key={`x${i}`} className="flex w-14 flex-col items-center text-xs text-[var(--brume)]"><i aria-hidden className="grid size-11 place-items-center rounded-full border-[1.5px] border-dashed border-[var(--brume)] text-lg not-italic">?</i></span>)}</p></div>
      <div><p className="doux text-sm">{w.possible.length === 1 ? a.nature : a.possible}</p><p className="mt-1 flex gap-1.5">{w.possible.map((k) => <span key={k} className="flex w-13 flex-col items-center text-xs"><Art svg={sceauSvg(k, w.possible.length === 1)} className="w-11" />{t.seals[k]}</span>)}</p></div>
    </div>
  );
}
const TRACE_D = (k: number) => traceSvg(k).match(/ d="([^"]+)"/)![1]!;
export { answerTo, lignes };
