"use client";
import type { domaine } from "@p2/pedagogy/client";
import { useLocale } from "@/i18n/client";
import { useD } from "@/i18n/domaine-client";
import { taupeTexte } from "@/i18n/domaine-taupe";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { ChoicesSuite } from "./choices-suite";
import { cap, dec, type T } from "./mots";
import { Detail, Jauge, KeyArt, Keys, Note, type Draft, type Opt } from "./outils";

export type { Draft } from "./outils";
type Lieu = { topic: string; subject: string };
/** Ce que chaque panneau reçoit : la partie, le choix en cours, les mots, et deux façons de nommer une leçon. */
export type Panel<V> = { v: MatchView; w: V; d: Draft; set: (d: Draft) => void; t: T; /** « Maths » */ brief: (x: Lieu) => string; /** « Mathématiques, Les fractions » */ sub: (x: Lieu) => string; name: (i: number) => string; n: (x: number) => string };

/** Le choix tout prêt quand il n'y en a qu'un. */
export function forced(v: MatchView): Draft {
  if (v.step !== "choose" || !v.world) return null;
  switch (v.mode) {
    case "le-plan-d-evasion": { const w = v.world as domaine.PlanView; return w.next.length === 1 ? { couvrir: w.next[0] } : null; }
    case "le-sauvetage": { const c = (v.world as domaine.SauvetageView).can; return c.ramener ? { ramener: true } : c.avancer ? { avancer: true } : c.revenir ? { revenir: true } : null; }
    case "la-double-mission": return (v.world as domaine.DoubleView).idle ? { attendre: true } : null;
    case "l-evasion-ultime": return (v.world as domaine.UltimeView).gate ? { grille: true } : null;
  }
  return null;
}
/** Un choix est prêt à partir dès qu'il existe : chaque touche du panneau ou du décor en donne un entier. */
export const complete = (v: MatchView, d: Draft): boolean => d !== null && v.step === "choose";

export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useD(), lang = useLocale(), full = (c: string) => v.subjects[c] ?? c;
  const p = { v, d, set, t, brief: (x: Lieu) => shortSubject(x.subject, full(x.subject), lang), sub: (x: Lieu) => `${full(x.subject)}, ${x.topic}`, name: (i: number) => v.seats[i]?.short ?? "", n: (x: number) => dec(t, x) };
  const body = (() => {
    switch (v.mode) {
      case "le-plan-d-evasion": return <Plan {...p} w={v.world as domaine.PlanView} />;
      case "la-collecte-d-informations": return <Collecte {...p} w={v.world as domaine.CollecteView} />;
      case "le-compte-a-rebours": return <Rebours {...p} w={v.world as domaine.ReboursView} />;
      case "le-gardien": return <Gardien {...p} w={v.world as domaine.GardienView} />;
      case "les-ressources-limitees": return <Ressources {...p} w={v.world as domaine.RessourcesDomaineView} />;
      case "le-plan-secret": return <Secret {...p} w={v.world as domaine.SecretView} />;
      case "la-taupe": return <Taupe {...p} w={v.world as domaine.TaupeView} />;
      default: return <ChoicesSuite {...p} />;
    }
  })();
  return <div className="space-y-4">{d ? null : <p className="font-bold">{t.play.tap}</p>}{body}</div>;
}

function Plan({ w, d, set, t, brief, sub, n }: Panel<domaine.PlanView>) {
  const a = t.act.plan, at = (d ? Object.values(d)[0] : undefined) as number | undefined, z = at === undefined ? null : w.zones[at]!;
  const state = (i: number, p: number) => { const l = w.zones[i]!.lit[p]; return l === null || l === undefined ? a.unknown : l ? a.lit : a.dark; };
  if (w.marche) return (
    <>
      <Keys label={a.cover} set={set} list={w.next.map((i) => { const x = w.zones[i]!; return { key: `${i}`, label: cap(t.mots.terrasse(i + 1)), note: x.path === null ? a.noInk : `${t.mots.passage(x.path + 1)}, ${state(i, x.path)}`, on: at === i, choice: { couvrir: i }, icon: "ombre" as const }; })} />
      {z ? <Detail icon="ombre" title={cap(t.mots.terrasse(at! + 1))} sub={sub(z)}>{a.coverHint(n(z.cover), n(w.coverNeed))}</Detail> : null}
    </>
  );
  const first = (i: number): Draft => { const x = w.zones[i]!; if (x.lit.some((l) => l === null)) return { observer: i }; return x.path === null ? { tracer: i, par: Math.max(0, x.lit.indexOf(false)) } : null; };
  return (
    <>
      <Note icon="plan">{a.left(w.prep - w.round + 1)}</Note>
      {z ? <Detail icon={"observer" in d! ? "oeil" : "plume"} title={"observer" in d! ? `${a.observe}${t.colon}${t.mots.terrasse(at! + 1)}` : a.trace((d!.par as number) + 1)} sub={sub(z)}>{"observer" in d! ? a.observeHint(n(z.scout), n(w.work)) : a.traceHint(n(z.votes[d!.par as number]!), n(w.work))}</Detail> : null}
      {z ? <Keys label={a.what} set={set} list={[...(z.lit.some((l) => l === null) ? [{ key: "o", label: a.observe, on: "observer" in d!, choice: { observer: at! }, icon: "oeil" as const }] : []), ...(z.path === null ? [0, 1, 2].map((p): Opt => ({ key: `p${p}`, label: a.trace(p + 1), note: state(at!, p), on: "tracer" in d! && d!.par === p, choice: { tracer: at!, par: p }, icon: z.lit[p] ? "lueur" : "plume" })) : [])]} /> : null}
      <Keys label={a.where} set={set} list={w.zones.map((x, i) => ({ key: `${i}`, label: cap(t.mots.terrasse(i + 1)), note: x.path !== null ? a.inked(x.path + 1) : brief(x), on: at === i, choice: first(i), off: !first(i) }))} />
    </>
  );
}

function Collecte({ w, d, set, t, brief, sub, n }: Panel<domaine.CollecteView>) {
  const a = t.act.collecte, m = w.mine, at = d?.fenetre as number | undefined, x = at === undefined ? null : w.windows[at]!, pres = !!d?.pres; if (!m) return null;
  const worth = m.notes.reduce((p, c) => p + c, 0) + w.trio * Math.min(...m.notes.map((k) => Math.min(3, Math.floor(k)))), row = (i: number) => t.mots.fenetre(3 - Math.floor(i / 4), (i % 4) + 1);
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold">{a.notes}{t.colon}{m.notes.map((k, i) => <span key={i}>{n(k)} {(t.lang === "fr" ? k < 2 : k === 1) ? t.mots.infos[i]!.replace(/^\S+ /, "") : t.mots.infosPl[i]}</span>)}</p>
      <Jauge part={m.attention / w.attentionMax} tint="#ef5b4c" label={cap(t.hud.attention(m.attention, w.attentionMax))} />
      {x ? (
        <><Detail icon={(["plan", "horaire", "cle"] as const)[x.kind]} title={cap(row(at!))} sub={sub(x)}>{pres ? a.nearHint(n(x.worth * 2), w.close) : a.farHint(n(x.worth), w.far)}{w.doubt.includes(at! % 4) ? ` ${a.doubt(w.watch)}` : ""}</Detail>
          <Keys set={set} list={[{ key: "l", label: a.far, on: !pres, choice: { fenetre: at!, pres: false }, icon: "loupe" }, { key: "p", label: a.near, on: pres, choice: { fenetre: at!, pres: true }, icon: "oeil" }]} /></>
      ) : d ? <Detail icon={d.abri ? "abri" : "ombre"} title={d.abri ? a.hide : a.blend}>{d.abri ? a.hideHint(n(worth)) : a.blendHint(w.calm)}</Detail> : null}
      <Keys label={a.other} set={set} list={[{ key: "abri", label: a.hide, note: a.hideHint(n(worth)).split(". ").at(-1), on: !!d?.abri, choice: { abri: true }, icon: "abri", off: worth <= 0 }, { key: "fondre", label: a.blend, on: !!d?.fondre, choice: { fondre: true }, icon: "ombre", off: m.attention <= 0 }]} />
      <Keys label={a.where} set={set} list={w.windows.map((y, i) => ({ key: `${i}`, label: brief(y), note: `${cap(row(i))}${t.colon}${t.mots.infos[y.kind]}, ${n(y.worth)}`, on: at === i, choice: { fenetre: i, pres }, icon: (["plan", "horaire", "cle"] as const)[y.kind] }))} />
    </>
  );
}

function Rebours({ v, w, d, set, t, brief, sub, name, n }: Panel<domaine.ReboursView>) {
  const a = t.act.rebours, me = w.agents[v.me!]!, here = w.doors[me.at], shut = here && here.left <= 0;
  const on = (k: string, x?: unknown) => !!d && k in d && (x === undefined || d[k] === x), k = d ? (Object.keys(d)[0] as string) : "", arg = d?.[k] as number;
  const door = k === "avancer" ? me.at : k === "tirer" ? w.agents[arg]!.at : arg;
  return (
    <>
      {d ? <Detail icon={k === "avancer" ? "pas" : k === "caler" ? "cale" : k === "tirer" ? "main" : "porte"} title={k === "avancer" ? a.go : k === "caler" ? a.wedge(arg + 1) : k === "tirer" ? a.pull(name(arg)) : a.lift(arg + 1)} sub={sub(w.doors[Math.min(door, w.doors.length - 1)]!)}>{k === "avancer" ? a.goHint(t.mots.porte(me.at + 1)) : k === "caler" ? a.wedgeHint(n(w.doors[arg]!.wedge)) : k === "tirer" ? a.pullHint : a.liftHint(n(w.doors[arg]!.lift), n(w.liftNeed))}</Detail> : null}
      <Keys set={set} list={[...(here && !shut ? [{ key: "a", label: a.go, note: `${cap(t.mots.porte(me.at + 1))}, ${brief(here)}`, on: on("avancer"), choice: { avancer: true }, icon: "pas" as const }] : []), ...w.doors.flatMap((x, i): Opt[] => (x.left <= 0 ? [{ key: `r${i}`, label: a.lift(i + 1), note: brief(x), on: on("relever", i), choice: { relever: i }, icon: "porte" }] : []))]} />
      <Keys label={a.group} set={set} list={[...w.doors.flatMap((x, i): Opt[] => (x.left > 0 ? [{ key: `c${i}`, label: a.wedge(i + 1), note: `${a.left(x.left)}, ${brief(x)}`, on: on("caler", i), choice: { caler: i }, icon: "cale" }] : [])), ...w.behind.slice(0, 12).map((j): Opt => ({ key: `t${j}`, label: a.pull(name(j)), note: cap(t.mots.salle(w.agents[j]!.at + 1)), on: on("tirer", j), choice: { tirer: j }, icon: "main" }))]} />
    </>
  );
}

function Gardien({ w, d, set, t, brief, sub }: Panel<domaine.GardienView>) {
  const a = t.act.gardien, cell = (c: number) => t.mots.haie(Math.floor(c / 4), (c % 4) + 1);
  if (w.mine) {
    const l = d?.lampe as number | undefined, p = d?.phare as number | undefined, topic = l ?? p;
    return (
      <>
        <Note icon="phare">{a.guard}</Note>
        {d ? <Detail icon={p === undefined ? "lampe" : "phare"} title={cap(p === undefined ? t.mots.lampes[l!]! : t.mots.phares[p]!)} sub={topic === undefined ? undefined : sub(w.cells[topic]!)}>{p === undefined ? a.lightHint : `${a.bigHint} ${a.lightHint}`}</Detail> : null}
        <Keys label={a.light} set={set} list={t.mots.lampes.map((x, i) => ({ key: `l${i}`, label: cap(x), note: w.hot.includes(i) ? a.hot : brief(w.cells[i]!), on: l === i, choice: { lampe: i }, icon: "lampe" as const, off: w.hot.includes(i) }))} />
        <Keys label={a.big} set={set} list={t.mots.phares.map((x, i) => ({ key: `p${i}`, label: cap(x), note: w.phare > 0 ? a.bigIn(w.phare) : brief(w.cells[i]!), on: p === i, choice: { phare: i }, icon: "phare" as const, off: w.phare > 0 }))} />
      </>
    );
  }
  const at = w.at ?? 0, to = d?.vers as number | undefined, way = (c: number) => (c === at + 4 ? a.step : c === at - 4 ? a.back : a.side((c % 4) + 1));
  return (
    <>
      <Note icon="ombre">{a.runner}{t.colon}{cell(at)}</Note>
      {d ? <Detail icon={d.ombre ? "ombre" : "pas"} title={d.ombre ? a.still : d.court ? a.run : way(to!)} sub={to === undefined ? undefined : sub(w.cells[to]!)}>{d.ombre ? a.stillHint : d.court ? a.runHint : a.stepHint(cell(to!))}</Detail> : null}
      <Keys label={a.where} set={set} list={[...[...w.near].sort((x, y) => y - x).map((c): Opt => ({ key: `n${c}`, label: way(c), note: `${cap(cell(c))}, ${brief(w.cells[c]!)}`, on: to === c && !d?.court, choice: { vers: c, court: false }, icon: "pas" })), ...w.far.map((c): Opt => ({ key: `f${c}`, label: a.run, note: `${cap(cell(c))}, ${brief(w.cells[c]!)}`, on: to === c && !!d?.court, choice: { vers: c, court: true }, icon: "vent" })), { key: "o", label: a.still, on: !!d?.ombre, choice: { ombre: true }, icon: "ombre" }]} />
      <p className="text-sm">{cap(t.hud.out(w.out, w.need))}{w.hot.length ? `. ${w.hot.map((i) => cap(t.mots.lampes[i]!)).join(", ")}${t.colon}${a.hot}` : ""}.</p>
    </>
  );
}

function Ressources({ w, d, set, t, brief, sub, n }: Panel<domaine.RessourcesDomaineView>) {
  const a = t.act.ressources, x = w.stages[w.now]!, half = w.hungry ? 0.5 : 1, f = d?.fouiller as number | undefined, icons = ["corde", "lampe", "vivres"] as const, has = w.chest[x.tool]! >= 0.05;
  return (
    <>
      <Jauge part={x.done / x.need} label={`${cap(t.mots.obstacles[x.kind]!)}${t.colon}${n(x.done)} / ${n(x.need)}`} />{w.hungry ? <Note icon="vivres">{a.hungry}</Note> : null}
      {d ? <Detail icon={f !== undefined ? icons[f] : d.passer === "outil" ? icons[x.tool] : "main"} title={f !== undefined ? a.find(t.mots.malle[f]!) : d.passer === "outil" ? a.tool(t.mots.outil[x.tool]!) : a.hands} sub={sub(f === undefined ? x : w.search[f]!)}>{f !== undefined ? a.findHint(n(Math.min(w.find, x.left[f]!)), n(x.left[f]!)) : d.passer === "outil" ? a.toolHint(n(w.unit * w.tool * half)) : a.handsHint(n(w.unit * half))}</Detail> : null}
      <Keys label={a.pass} set={set} list={[{ key: "o", label: a.tool(t.mots.outil[x.tool]!), note: has ? brief(x) : a.empty, on: d?.passer === "outil", choice: { passer: "outil" }, icon: icons[x.tool], off: !has }, { key: "m", label: a.hands, note: brief(x), on: d?.passer === "mains", choice: { passer: "mains" }, icon: "main" }]} />
      <Keys label={a.search} set={set} list={[0, 1, 2].map((k) => ({ key: `f${k}`, label: a.find(t.mots.malle[k]!), note: x.left[k]! < 0.05 ? a.none : brief(w.search[k]!), on: f === k, choice: { fouiller: k }, icon: icons[k], off: x.left[k]! < 0.05 }))} />
    </>
  );
}

const TEINTE = ["#ef5b4c", "#ffc857", "#3fb39a", "#5b8fe6"];
function Secret({ w, d, set, t, sub, brief, name }: Panel<domaine.SecretView>) {
  const a = t.act.secret, me = w.mine!, mine = w.hatches[me]!, word = (e: number, x: number) => (e === 0 ? t.mots.signes[x]! : e === 1 ? t.mots.couleurs[x]! : t.mots.tours(x + 1)), code = d?.ouvrir as number[] | undefined, to = d?.souffler as number | undefined, e = d?.quoi as number | undefined, known = mine.code, miss = known.filter((x) => x === null).length;
  const face = (k: number, x: number) => (k === 0 ? (["lune", "feuille", "cle", "plume"] as const)[x] : k === 2 ? ("tour" as const) : undefined), dot = (x: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="${TEINTE[x]}"/></svg>`;
  const start = () => known.map((x) => x ?? 0), tell = w.hatches.flatMap((h, j) => h.mine.map((k) => ({ j, k, x: h.code[k]! })));
  return (
    <>
      {to !== undefined ? <Detail icon="souffle" title={a.tellTo(name(to), t.mots.elements[e!]!)} sub={sub(w.hatches[to]!)}>{a.tellHint(word(e!, w.hatches[to]!.code[e!]!))}</Detail>
        : d?.guet ? <Detail icon="oeil" title={a.watch} sub={sub(w.post)}>{a.watchHint(w.extraLeft)}</Detail>
        : code ? <Detail icon="porte" title={a.open} sub={sub(mine)}>{a.openHint} {miss ? a.missing(miss) : a.sure}</Detail> : null}
      {code ? <fieldset className="space-y-2.5"><legend className="mb-1.5 font-bold">{a.compose}</legend>{code.map((x, k) => <div key={k} role="group" aria-label={t.mots.elements[k]} className="flex flex-wrap items-center gap-2"><span className="w-full text-sm">{cap(t.mots.elements[k]!)}</span>{Array.from({ length: w.values }, (_, i) => <button key={i} type="button" aria-pressed={x === i} disabled={known[k] !== null && known[k] !== i} onClick={() => set({ ouvrir: code.map((y, q) => (q === k ? i : y)) })} className="d-touche"><KeyArt icon={face(k, i)} art={k === 1 ? dot(i) : undefined} />{word(k, i)}</button>)}</div>)}</fieldset> : null}
      <Keys label={a.tell} set={set} list={tell.map(({ j, k, x }) => ({ key: `${j}/${k}`, label: a.tellTo(name(j), word(k, x)), note: brief(w.hatches[j]!), on: to === j && e === k, choice: { souffler: j, quoi: k }, icon: face(k, x), art: k === 1 ? dot(x) : undefined }))} />
      {mine.open ? <Note icon="porte">{a.done}</Note> : null}
      <Keys label={a.mine} set={set} list={[...(mine.open ? [] : [{ key: "ouvrir", label: a.open, note: miss ? a.missing(miss) : brief(mine), on: !!code, choice: { ouvrir: code ?? start() }, icon: "porte" as const }]), { key: "guet", label: a.watch, note: brief(w.post), on: !!d?.guet, choice: { guet: true }, icon: "oeil" }]} />
      {mine.tries.length ? <ul className="space-y-1 text-sm">{mine.tries.map((x, i) => <li key={i}>{a.tries(x.guess.map((y, k) => word(k, y)).join(", "), x.right)}</li>)}</ul> : null}
    </>
  );
}

function Taupe({ v, w, d, set, t, brief, sub, name }: Panel<domaine.TaupeView>) {
  const a = t.act.taupe, spy = d?.surveiller as number | undefined, dig = d?.creuser as number | undefined, leak = d?.renseigner as number | undefined, free = w.agents.map((_, j) => j).filter((j) => j !== v.me && !w.agents[j]!.shown), at = dig ?? leak, mole = w.mole, x2 = taupeTexte(t.lang), shown = mole && w.agents[v.me!]!.shown;
  const facts = (
    <>
      {w.known.length ? <div><p className="font-bold">{a.known}</p><ul className="text-sm">{w.known.map((k, i) => <li key={i}>{(k.mole ? a.saw : a.clear)(name(k.who), k.round)}</li>)}</ul></div> : null}
      {w.leaks.length ? <div><p className="font-bold">{a.leaks}</p><ul className="text-sm">{w.leaks.map((l, i) => <li key={i}>{a.leakAt(l.round, t.mots.galeries[l.post]!, l.who.map((j) => (j === v.me ? t.play.you : name(j))).join(", "))}</li>)}</ul></div> : null}
    </>
  );
  if (w.council) return (
    <>
      <Note icon="oeil">{a.vote}</Note>{d ? <Detail icon={d.vote === null ? "ombre" : "oeil"} title={d.vote === null ? a.abstain : a.voteFor(name(d.vote as number))}>{d.vote === null ? a.abstainHint : a.voteHint}</Detail> : null}
      {facts}
      <Keys set={set} list={[...free.map((j): Opt => ({ key: `${j}`, label: name(j), on: !!d && d.vote === j, choice: { vote: j } })), { key: "x", label: a.abstain, on: !!d && d.vote === null, choice: { vote: null }, icon: "ombre" }]} />
    </>
  );
  return (
    <>
      <Note icon={mole ? "ombre" : "pioche"}>{shown ? x2.found : mole ? `${a.mole} ${w.partners.map((j) => a.partner(name(j))).join(" ")}` : a.loyal}</Note>
      {d ? <Detail icon={spy !== undefined ? "oeil" : leak !== undefined ? "souffle" : "pioche"} title={spy !== undefined ? `${a.spy}${t.colon}${name(spy)}` : `${leak !== undefined ? (shown ? x2.slow : a.leak) : a.dig}${t.colon}${t.mots.galeries[at!]}`} sub={at === undefined ? undefined : sub(w.posts[at]!)}>{spy !== undefined ? a.spyHint : leak !== undefined ? (shown ? x2.slowHint : x2.leakHint(dec(t, w.fall))) : a.digHint}</Detail> : null}
      <Keys label={a.dig} set={set} list={w.posts.map((x, i) => ({ key: `c${i}`, label: cap(t.mots.galeries[i]!), note: brief(x), on: dig === i, choice: { creuser: i }, icon: "pioche" as const }))} />
      {mole && w.busy ? <p className="text-sm">{x2.busy}</p> : mole ? <Keys label={shown ? x2.slow : a.leak} set={set} list={w.posts.map((x, i) => ({ key: `r${i}`, label: cap(t.mots.galeries[i]!), note: brief(x), on: leak === i, choice: { renseigner: i }, icon: shown ? "ombre" as const : "souffle" as const }))} /> : null}
      <Keys label={a.spy} set={set} list={free.map((j) => ({ key: `s${j}`, label: name(j), note: w.agents[j]!.away ? a.away : undefined, on: spy === j, choice: { surveiller: j }, icon: "oeil" as const, off: w.agents[j]!.away }))} />
      {facts}{w.nextCouncil ? <p className="text-sm">{a.next(w.nextCouncil)}</p> : null}
    </>
  );
}
