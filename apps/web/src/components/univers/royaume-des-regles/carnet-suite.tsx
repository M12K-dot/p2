"use client";
import { royaume, type CampsView, type CibleView, type ClassesView } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useR } from "@/i18n/royaume-client";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { ARTICLE, Art, CHARGE, COURONNE, ECU, GRAINE, MAISON, MONDE, ROULEAU } from "./art";
import { num } from "./choix";
import { H, Joueurs, Note, Plaque, Replie, SujetEtNiveau, Tuiles, useSujets, type Opt, type Panneau } from "./tuiles";

const nom = (v: MatchView, i: number, toi: string) => (i === v.me ? toi : v.seats[i]!.short);
export function CarnetSuite(o: Panneau) {
  switch (o.v.mode) {
    case "la-partie-a-handicap": return <Handicap {...o} />; case "le-jeu-des-alliances": return <Alliances {...o} />; case "le-marche-des-regles": return <Marche {...o} />; case "la-double-verite": return <Verite {...o} />; case "le-jeu-a-information-incomplete": return <Incomplete {...o} />;
    case "le-defi-du-maitre-du-jeu": return <Maitre {...o} />; case "la-realite-inversee": return <Realite {...o} />; case "le-jeu-sans-hasard": return <Hasard {...o} />;
    default: return o.v.universe === "classe-furtive" ? <Invite {...o} /> : null;
  }
}
function Handicap({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.HandicapView, s = useSujets(v), mene = v.me !== null && w.tete.includes(v.me), libre = v.variant === "honneur", brume = d?.charge === "brouillard";
  return <>
    {can ? <>{mene || libre ? <><H>{mene ? a.load : a.loadFree}</H>{mene ? <Note>{a.loadLead}</Note> : null}<Tuiles label={a.load} touche={touche} cols="" list={[...w.offres.map((c): Opt => ({ key: c, label: r.charges[c]![0], note: r.charges[c]![1], icone: CHARGE[c], on: d?.charge === c, touche: { charge: c } })), ...(mene ? [] : [{ key: "sans", label: a.noLoad, on: d?.charge === undefined, touche: { charge: null } }])]} /></> : null}
      <H>{a.subject}</H>{brume ? <Note>{a.imposed(s.nom(w.sujets[w.impose]!.subject))}</Note> : null}<Tuiles label={a.subject} touche={touche} cols="sm:grid-cols-3" list={s.opts(w.sujets, d, { off: (k) => brume && k !== w.impose })} />
      <H>{a.pace}</H><Tuiles label={a.pace} touche={touche} cols="grid-cols-3" serre list={royaume.PAS.map((n, k) => ({ key: String(k), label: r.allures[k]!, note: `${a.steps(n)}, ${a.levels[k]}`, on: d?.a === k, touche: { a: k } }))} /></> : null}
    <Joueurs v={v} dit={(i) => { const x = w.coureurs[i]!; return `${a.at(x.at, w.piste)}${x.panache ? `, ${a.panache(x.panache)}` : ""}${w.tete.includes(i) ? `, ${a.leader}` : ""}`; }} />
  </>;
}
function Alliances({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.AlliancesView, s = useSujets(v), allies = (d?.allies as number[] | undefined) ?? [], pistes = (i: number) => (w.pistes ? `${a.maybe}${r.colon}${w.pistes[i]!.map((m) => r.maisons[m]).join(", ")}` : undefined), autres = v.seats.filter((x) => x.i !== v.me);
  return <>
    {w.mine === null ? null : <Plaque><span className="flex items-center gap-3"><Art svg={MAISON[w.mine]!} className="w-12 shrink-0" /><span><b className="block">{a.house(r.maisons[w.mine]!)}</b>{a.allies(w.allies)}</span></span></Plaque>}
    {can && !w.finale ? <><H>{a.help}</H><Note>{a.helpHint(w.hausses[0])}{w.sujets[0] ? ` ${s.nom(w.sujets[0].subject)}${w.sujets[0].topic ? `, ${w.sujets[0].topic}` : ""}.` : ""}</Note>
      <Tuiles label={a.help} touche={touche} list={autres.map((x) => ({ key: String(x.i), label: x.short, note: pistes(x.i), on: d?.aide === x.i, touche: { aide: x.i } }))} /><Tuiles touche={touche} cols="" list={[{ key: "soi", label: a.self, note: a.selfHint(w.hausses[1]), icone: w.mine === null ? undefined : MAISON[w.mine], on: d?.soi === true, touche: { soi: true } }]} /></> : null}
    {can && w.finale ? <><H>{a.name(w.allies)}</H><Note>{a.nameHint(w.hausses[2])}</Note><Tuiles label={a.name(w.allies)} touche={touche} list={autres.map((x) => { const on = allies.includes(x.i); return { key: String(x.i), label: x.short, note: pistes(x.i), on, touche: { allies: on ? allies.filter((z) => z !== x.i) : [...allies, x.i].slice(-w.allies) } }; })} /></> : null}
    <Replie titre={a.pages} open={w.finale}>{w.pages.length ? <ol className="space-y-2.5">{[...w.pages].map((p, k) => <li key={k} className="border-l-[5px] border-[var(--lilas)] pl-3 text-[0.95rem] leading-snug"><b>{a.round(k + 1)}</b><span className="block">{p.aides.map(([x, y]) => (x === y ? a.alone(nom(v, x, r.play.you)) : a.helped(nom(v, x, r.play.you), nom(v, y, r.play.you)))).join(", ")}</span><span className="block font-bold">{p.hausses.flatMap((n, m) => (n ? [a.rose(r.maisons[m]!, n)] : [])).join(", ")}</span></li>)}</ol> : <Note>{a.noPage}</Note>}</Replie>
  </>;
}
function Marche({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.MarcheView, s = useSujets(v), bourse = v.me === null ? 0 : w.ecus[v.me]!, dit = (x: { x: string; t: number }) => r.etals[x.x]![1].replace("{t}", s.court(w.sujets[x.t]!.subject)).replace("{n}", String(w.valeurs[2])), vise = w.lois.find((l) => l.x === "matiere");
  return <>
    {v.me === null ? null : <p className="flex items-center gap-2 font-bold"><Art svg={ECU} className="w-7" />{a.purse(bourse)}</p>}
    {w.marche ? <>{can ? <H>{a.stall}</H> : null}<Tuiles label={a.stall} touche={touche} cols="" list={[...w.etal.map((l, k): Opt => ({ key: l.x, label: `${r.etals[l.x]![0]}, ${a.price(l.prix)}`, note: dit(l), icone: ROULEAU[l.x], on: d?.achat === k, touche: { achat: k }, off: !can || l.prix > bourse })), { key: "rien", label: a.buyNone, on: !!d && d.achat === null, touche: { achat: null }, off: !can }]} /></>
      : <><H>{a.inForce}</H>{w.lois.length ? <ul className="space-y-2">{w.lois.map((l) => <li key={l.x} className="flex items-start gap-3 leading-snug"><Art svg={ROULEAU[l.x]!} className="w-10 shrink-0" /><span><b>{r.etals[l.x]![0]}</b> <span className="text-sm">({l.par.length ? a.boughtBy(l.par.map((i) => nom(v, i, r.play.you)).join(", ")) : a.gift})</span><span className="block text-[0.95rem]">{dit(l)}</span></span></li>)}</ul> : <Note>{a.noRule}</Note>}
        {can ? <SujetEtNiveau v={v} d={d} touche={touche} sujets={w.sujets} simple={a.price(w.valeurs[0])} dure={a.price(w.valeurs[1])} note={(k) => (vise?.t === k ? r.etals.matiere![0] : undefined)} /> : null}</>}
    <Joueurs v={v} dit={(i) => a.price(w.ecus[i]!)} />
  </>;
}
function Verite({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.VeriteView, voix = (p: number) => v.picks.filter((x) => (x.choice as { porte?: number } | null)?.porte === p).map((x) => nom(v, x.seat, r.play.you)).join(", ");
  return <>
    <Plaque>{w.carte.ask ? <span className="block text-[0.95rem]"><MathText>{w.carte.ask}</MathText></span> : null}<b className="r-titre text-xl"><MathText>{w.carte.dit}</MathText></b></Plaque>
    <Tuiles label={a.which} touche={touche} cols="" list={w.carte.portes.map((x, k) => ({ key: String(k), label: <MathText>{x}</MathText>, note: [a.door[k], voix(k)].filter(Boolean).join(". "), on: d?.porte === k, touche: { porte: k }, off: !can }))} />
    {can ? <Tuiles touche={touche} cols="" list={[{ key: "jure", label: a.swear, note: a.swearHint, icone: COURONNE, on: d?.jure === true, touche: { jure: d?.jure !== true } }]} /> : null}
    {w.passee ? <Replie titre={a.before}><p className="leading-snug">{a.truth}{r.colon}<MathText>{w.passee.dit}</MathText>{r.colon}<b><MathText>{w.passee.vrai}</MathText></b></p></Replie> : null}
    <Joueurs v={v} dit={(i) => a.gain(w.pts[i]!)} />
  </>;
}
function Incomplete({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.IncompleteView, x = r.dossiers[w.dossier]!, s = useSujets(v), donnee = (k: number) => `${x.d[k]![0]}${x.d[k]![1] ? ` (${x.d[k]![1]})` : ""}`, vues = w.donnees.flatMap((c, k) => (c ? [{ c, k }] : []));
  return <>
    <Plaque><b className="r-titre text-xl">{x.q}</b></Plaque>{w.fini ? <p className="font-bold">{a.doneAdvice}</p> : null}
    {vues.length ? <div className="overflow-x-auto"><table className="w-full text-[0.95rem]"><thead><tr><td />{vues.map(({ k }) => <th key={k} scope="col" className="px-1.5 pb-1 text-left align-bottom leading-tight">{donnee(k)}</th>)}</tr></thead><tbody>{x.noms.map((n, i) => <tr key={n} className="border-t-2 border-[var(--sable)]"><th scope="row" className="py-1.5 pr-2 text-left leading-tight">{n}</th>{vues.map(({ c, k }) => <td key={k} className="px-1.5 text-lg font-bold tabular-nums">{c[i]}</td>)}</tr>)}</tbody></table></div> : null}
    {can ? <><H>{a.ask}</H><Tuiles label={a.ask} touche={touche} list={w.donnees.flatMap((c, k): Opt[] => (c ? [] : [{ key: `d${k}`, label: donnee(k), note: s.court(w.sujets[k]!.subject), on: d?.demande === k, touche: { demande: k } }]))} />
      <H>{a.decide}</H><Note>{a.decideHint(w.vaut)}</Note><Tuiles label={a.decide} touche={touche} list={x.noms.map((n, k) => ({ key: `n${k}`, label: n, on: d?.tranche === k, touche: { tranche: k } }))} /></> : null}
    {w.passes.length ? <Replie titre={a.pastAdvice}><ul className="space-y-1">{w.passes.map((p, k) => { const o = r.dossiers[p.d]!; return <li key={k} className="leading-snug">{o.q} <b>{p.dit === p.bon ? a.wasRight(o.noms[p.dit]!) : a.wasWrong(o.noms[p.dit]!, o.noms[p.bon]!)}</b>.</li>; })}</ul></Replie> : null}
    <Joueurs v={v} dit={(i) => a.gain(w.joueurs[i]!.pts)} />
  </>;
}
function Loi({ v }: { v: MatchView }) { const r = useR(), a = r.act, w = v.world as royaume.MaitreView; return <div><H>{a.law}</H><ul className="mt-1.5 space-y-1">{royaume.ARTICLES.map((k, i) => <li key={k} className={cn("flex items-center gap-2.5 px-1.5 py-0.5 leading-tight", w.dernier === i && "bg-[var(--citron)]")}><Art svg={ARTICLE[i]!} className="w-7 shrink-0" /><span><b>{r.articles[k]![0]}{r.colon}</b>{r.articles[k]![1][w.loi[i]!]}</span></li>)}</ul></div>; }
function Maitre({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.MaitreView, art = num(d?.article), n = v.seats.length, fav = w.loi[1]! - 1;
  return <>
    <p className="font-bold">{w.arbitre === v.me ? a.youReferee : a.referee(v.seats[w.arbitre]!.short)}{w.annonce === null ? "" : ` ${a.announced(w.annonce)}`}</p>
    {can && w.arbitrage ? <><H>{a.change}</H><Tuiles label={a.change} touche={touche} cols="" list={royaume.ARTICLES.map((k, i) => ({ key: k, label: r.articles[k]![0], note: `${a.now}${r.colon}${r.articles[k]![1][w.loi[i]!]}`, icone: ARTICLE[i], on: art === i, touche: { article: i } }))} />
      {art === null ? null : <><H>{a.changeTo}</H><Tuiles label={a.changeTo} touche={touche} cols="" list={r.articles[royaume.ARTICLES[art]!]![1].map((x, p) => ({ key: String(p), label: x, note: w.loi[art] === p ? a.now : undefined, on: d?.position === p, touche: { position: p }, off: w.loi[art] === p }))} /></>}
      <H>{a.guess}</H><Note>{a.guessHint(...w.primes)}</Note><Tuiles label={a.guess} touche={touche} cols="grid-cols-5" serre list={Array.from({ length: n }, (_, k) => ({ key: String(k), label: <span className="r-titre text-xl">{k}</span>, on: d?.pari === k, touche: { pari: k } }))} /></>
      : <><Loi v={v} />{v.me !== null && w.bas.includes(v.me) && w.loi[2] ? <p className="font-bold">{a.helpedNow}</p> : null}{can ? <SujetEtNiveau v={v} d={d} touche={touche} sujets={w.sujets} note={(k) => (fav === k ? `+2` : undefined)} simple={a.gain([2, 1, 3][w.loi[0]!]!)} dure={a.gain([3, 5, 3][w.loi[0]!]!)} /> : null}</>}
    <Note>{a.nextRef(nom(v, w.suivant, r.play.you))}</Note><Joueurs v={v} dit={(i) => a.gain(w.pts[i]!)} />
  </>;
}
function Realite({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.RealiteView, m = r.mondes[w.monde]!, t = w.mine, clos = t !== null && w.suites.every((x) => x.prises[t]);
  return <>
    <Plaque><span className="flex items-center gap-3"><Art svg={MONDE[w.monde]!} className="w-14 shrink-0" /><span><b className="r-titre block text-xl">{m.t}</b>{m.x}</span></span></Plaque>
    <p className="font-bold">{a.stop(w.escale, w.escales)}</p>{clos && v.status === "PLAYING" ? <Note>{a.closed}</Note> : null}
    <H>{a.pick}</H><Tuiles label={a.pick} touche={touche} cols="" list={w.suites.map((x, i): Opt => { const mien = t === null ? null : x.prises[t], eux = t === null ? null : x.prises[1 - t]; return { key: String(x.k), label: `${"ABCDEF"[i]}. ${m.s[x.k]}`, note: [x.vrai === null ? "" : x.vrai ? a.trueThere : a.falseThere, mien ? (mien.juste ? a.oursOk : a.oursKo) : "", eux?.juste ? a.theirsOk : ""].filter(Boolean).join(", ") || undefined, on: d?.suite === x.k, touche: { suite: x.k }, off: !can || !!mien }; })} />
    {can ? <><H>{a.there}</H><Tuiles label={a.there} touche={touche} list={[{ key: "oui", label: a.yes, on: d?.vrai === true, touche: { vrai: true } }, { key: "non", label: a.no, on: d?.vrai === false, touche: { vrai: false } }]} /></> : null}
    {w.corrige && w.corrige.m !== w.monde ? <Replie titre={a.lastWorld}><p className="font-bold">{r.mondes[w.corrige.m]!.t}</p><ul className="space-y-1">{w.corrige.suites.map((x) => <li key={x.k} className="leading-snug">{r.mondes[w.corrige!.m]!.s[x.k]} <b>{x.vrai ? a.trueThere : a.falseThere}</b></li>)}</ul></Replie> : null}
  </>;
}
function Hasard({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.HasardView, s = useSujets(v), N = royaume.CASES, base = w.mine * N, autre = (1 - w.mine) * N;
  const cote = (from: number, titre: string) => <li><b>{titre}{r.colon}</b>{Array.from({ length: N }, (_, k) => w.plat[from + k]).join(", ")}</li>;
  return <>
    <p className="r-titre text-xl">{a.taken(w.pris[w.mine], w.pris[1 - w.mine]!)}</p>{w.fini ? <p className="font-bold">{a.boardDone}</p> : w.aMoi || w.lui === null || v.me === null ? null : <p className="font-bold">{a.theirTurn(v.seats[w.lui]!.short)}</p>}
    {can ? <><H>{a.pit}</H><Tuiles label={a.pit} touche={touche} list={w.jouables.map((k) => ({ key: String(k), label: `${a.pitN(k + 1)}, ${a.seeds(w.plat[base + k]!)}`, note: `${s.court(w.sujets[k]!.subject)}. ${a.landing(royaume.semer(w.plat, base + k).pris)}`, icone: GRAINE, on: d?.trou === k, touche: { trou: k } }))} /></> : null}
    <Replie titre={a.board}><ul className="tabular-nums">{cote(base, a.mySide)}{cote(autre, a.theirSide)}</ul></Replie>
  </>;
}
/** Les trois jeux que La Classe Furtive prête au Grand tournoi : leurs mots, nos pièces. */
function Invite({ v, d, touche, can }: Panneau) {
  const t = useU().f, a = t.act, s = useSujets(v);
  if (v.mode === "la-cible") { const w = v.world as CibleView, plein = v.me !== null && w.agents[v.me]!.full; return <><p className="font-bold">{t.hud.hp} {w.hp}/{w.max}</p>{can ? <Tuiles touche={touche} list={[...w.points.map((p, i): Opt => ({ key: p.part, label: a.parts[p.part], note: p.broken ? a.broken : `${s.court(p.subject)}. ${a.powers[p.part]}`, on: d?.at === i, touche: { at: i }, off: p.broken || p.locked })), { key: "abri", label: a.cover, note: plein ? a.full : a.coverHint, on: d?.cover === true, touche: { cover: true }, off: plein }]} /> : null}</>; }
  if (v.mode === "classe-contre-classe") { const w = v.world as ClassesView; return <><p className="font-bold">{t.lobby.team[0]} {w.sides[0]!.wall}, {t.lobby.team[1]} {w.sides[1]!.wall}</p><Note>{s.nom(w.subject)}, {w.topic}</Note>{can ? <Tuiles touche={touche} cols="" list={[{ key: "attaque", label: a.attack, note: a.attackHint, on: d?.act === "attaque", touche: { act: "attaque" }, off: w.only === "protege" }, { key: "protege", label: a.protect, note: a.protectHint, on: d?.act === "protege", touche: { act: "protege" }, off: w.only === "attaque" }]} /> : null}</>; }
  const w = v.world as CampsView, q = t.dilemmas[w.dilemma]!, act = d?.act as string | undefined;
  return <>
    <Plaque><b className="r-titre text-xl">{q.q}</b></Plaque>{w.mine === null ? null : <Note>{a.camp}{t.colon}{t.camps[w.mine]}, « {w.mine ? q.b : q.a} ».</Note>}
    {!can ? null : w.phase === "camp" ? <Tuiles touche={touche} cols="" list={[0, 1].map((c) => ({ key: String(c), label: c ? q.b : q.a, note: t.camps[c], on: d?.camp === c, touche: { camp: c } }))} />
      : w.phase === "final" ? <Note>{a.finalHint}</Note> : <><Tuiles touche={touche} cols="" list={([["peser", a.weigh, a.weighHint], ["observer", a.observe, a.observeHint], ["rallier", a.rally, a.rallyHint]] as const).map(([k, label, note]) => ({ key: k, label, note, on: act === k, touche: { act: k } }))} />
        {act === "observer" || act === "rallier" ? <><H>{a.on}</H><Tuiles touche={touche} list={v.seats.flatMap((x): Opt[] => (x.i === v.me || (act === "observer" && w.agents[x.i]!.camp !== null) ? [] : [{ key: String(x.i), label: x.short, note: w.agents[x.i]!.camp === null ? undefined : t.camps[w.agents[x.i]!.camp!], on: d?.on === x.i, touche: { act, on: x.i } }]))} /></> : null}</>}
  </>;
}
