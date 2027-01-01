"use client";
import { royaume } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useR } from "@/i18n/royaume-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Art, COURONNE, Carte, DRAPEAU_C, PIECE, PIEGE, drapeau, trait8 } from "./art";
import { CarnetSuite } from "./carnet-suite";
import { LOI_VIDE, TOURNOI, epreuveDe, loiAvec, merge, num, type Draft } from "./choix";
import { butDit, carteDite, loiDite, nomDuJeu } from "./recit";
import { H, Joueurs, Note, Plaque, Replie, SujetEtNiveau, Tuiles, useSujets, type Opt, type Panneau } from "./tuiles";

/** Le panneau de jeu : les mêmes choix que sur le plateau, écrits, et tout ce que la partie a déjà appris. */
export function Carnet({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; can: boolean }) {
  const jeu = epreuveDe(v), o: Panneau = { v: jeu, d, can, touche: (c) => set(merge(v, d, c)) };
  return <>{v.mode === TOURNOI ? <Epreuves v={v} /> : null}<Jeu {...o} /></>;
}
function Jeu(o: Panneau) {
  switch (o.v.mode) {
    case "le-jeu-inconnu": return <Inconnu {...o} />; case "la-regle-cachee": return <Cachee {...o} />; case "le-contrat": return <Contrat {...o} />; case "le-pari-intellectuel": return <Pari {...o} />; case "le-createur-de-jeu": return <Createur {...o} />; case "le-jeu-inverse": return <Inverse {...o} />;
    default: return <CarnetSuite {...o} />;
  }
}
/** Les cinq fanions du Grand tournoi, et les couronnes de chacun. */
function Epreuves({ v }: { v: MatchView }) {
  const r = useR(), a = r.act, w = v.world as royaume.TournoiView, text = r.modes[w.jeu.split("/")[1]!];
  return <>
    <ol className="flex gap-1.5">{w.tirage.map((x, k) => <li key={k} className={cn("min-w-0 flex-1 text-center text-[0.7rem] leading-tight font-bold", k > w.k && "opacity-70")}><Art svg={drapeau(DRAPEAU_C[k]!, k < w.k ? "gagne" : k === w.k ? "encours" : "avenir")} className="mx-auto w-8" /><span className="sr-only">{a.game(k + 1)}{r.colon}</span>{x ? nomDuJeu(r, x) : a.next}</li>)}</ol>
    <Plaque><b className="r-titre block text-xl">{nomDuJeu(r, w.jeu)}</b><span className="text-sm">{a.from(r.univers[w.jeu.split("/")[0]!]!)}. </span>{text ? <span className="block text-[0.95rem]">{text.brief}</span> : null}</Plaque>
    <Replie titre={a.table}><ol className="space-y-1">{[...v.seats].sort((x, y) => w.pts[y.i]! - w.pts[x.i]!).map((s) => <li key={s.i} className="flex items-center gap-2 font-bold"><Art svg={COURONNE} className="w-6" /><span className="min-w-0 flex-1 truncate">{s.me ? r.play.you : s.short}</span>{a.crowns(w.pts[s.i]!)}</li>)}</ol></Replie>
  </>;
}
function Inconnu({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.InconnuView, s = useSujets(v), C4 = royaume.COTE;
  return <>
    {w.but ? <Plaque face="var(--citron)" cote="var(--ambre)" dessus="var(--encre)"><b>{a.goal(butDit(r, w.but))}</b>{v.status === "PLAYING" ? <span className="block">{a.found}</span> : null}</Plaque> : w.mine ? <p className="font-bold">{!w.poses.length ? a.noPose : w.lanternes === null ? a.foggy : `${a.lit(w.lanternes)}.`}</p> : null}
    {can ? <><H>{a.piece}</H><Tuiles label={a.piece} touche={touche} cols="grid-cols-3" list={r.pieces.map((x, p): Opt => ({ key: x, label: x, note: s.court(w.sujets[p]!.subject), icone: PIECE[p], on: d?.p === p, touche: { p } }))} />
      <Replie titre={a.where}><div role="group" aria-label={a.where} className="grid max-w-72 grid-cols-4 gap-1.5">{w.cases.map((p, at) => { const on = d?.at === at, pose = on ? num(d?.p) : p; return <button key={at} type="button" className="r-bois r-tuile aspect-square !justify-center !p-1" aria-pressed={on} disabled={p === d?.p} aria-label={`${a.case(Math.floor(at / C4) + 1, (at % C4) + 1)}${r.colon}${p === null ? a.free : r.pieces[p]}`} onClick={() => touche({ at })}>{pose === null ? null : <Art svg={PIECE[pose]!} className="w-10" />}</button>; })}</div></Replie></> : null}
    {w.poses.length ? <Replie titre={a.history}><ol className="space-y-1">{[...w.poses].reverse().map((p, k) => <li key={k} className="flex items-center gap-2 leading-tight"><Art svg={PIECE[p.p]!} className="w-7 shrink-0" /><span>{a.case(Math.floor(p.at / C4) + 1, (p.at % C4) + 1)}{r.colon}<b>{p.n < 0 ? "?" : a.lit(p.n)}</b></span></li>)}</ol></Replie> : null}
  </>;
}
function Cachee({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.CacheeView, s = useSujets(v), dire = d?.dire as royaume.Loi | undefined, rang = (k: "c" | "f" | "n", titre: string, mots: readonly string[]) => <div><p className="text-sm font-bold">{titre}</p><div role="group" aria-label={titre} className="mt-0.5 flex flex-wrap gap-1.5">{[null, ...mots.keys()].map((x) => <button key={String(x)} type="button" className="r-bois r-tuile !min-h-11 !px-2.5 text-[0.95rem]" aria-pressed={dire![k] === x} onClick={() => touche(loiAvec(d, k, x))}>{x === null ? a.any : <><Art svg={trait8(k, x)} className="w-6" />{mots[x]}</>}</button>)}</div></div>;
  const petites = (ok: boolean) => { const l = w.vus.filter((x) => x.ok === ok); return <div><p className="text-sm font-bold">{ok ? a.passes : a.refused}</p><ul className="mt-1 flex min-h-12 flex-wrap gap-1">{l.map((x, k) => <li key={k} className="w-9"><Carte x={x} /><span className="sr-only">{carteDite(r, x)}</span></li>)}</ul></div>; };
  return <>
    {w.loi ? <Plaque face="var(--citron)" cote="var(--ambre)" dessus="var(--encre)"><b>{loiDite(r, w.loi, w.ou)}</b></Plaque> : null}
    {can ? <><Tuiles touche={touche} list={[{ key: "montrer", label: a.show, on: !dire, touche: {} }, { key: "dire", label: a.say, on: !!dire, touche: LOI_VIDE }]} />
      {dire ? <div className="space-y-2.5"><Note>{a.sayHint(w.conditions)}{w.conditions > 1 ? ` ${w.ou ? a.or : a.and}` : ""} {a.left(w.restantes)}.</Note>{rang("c", a.color, r.couleurs)}{rang("f", a.figure, r.figures)}{rang("n", a.number, r.nombres)}{royaume.conditions(dire) ? <p className="font-bold">{loiDite(r, dire, w.ou)}</p> : null}</div>
        : <div role="group" aria-label={a.show} className="grid grid-cols-5 gap-1.5">{w.main.map((x, k) => <button key={k} type="button" aria-pressed={d?.carte === k} onClick={() => touche({ carte: k })} className="text-center text-xs leading-tight font-bold transition-transform aria-pressed:-translate-y-1.5"><Carte x={x} className={cn("mx-auto max-w-20", d?.carte === k && "outline-4 outline-offset-2 outline-[var(--cerise)]")} /><span className="sr-only">{carteDite(r, x)}. </span><span className="mt-1.5 block text-[0.68rem] tracking-tight hyphens-auto [overflow-wrap:anywhere]">{s.court(w.sujets[x.f]!.subject)}</span></button>)}</div>}</> : null}
    {w.vus.length ? <div><H>{a.past}</H><div className="mt-1 grid grid-cols-2 gap-3">{petites(true)}{petites(false)}</div></div> : <Note>{a.noCard}</Note>}
    {w.mine === null ? null : <Note>{a.others(w.autres)}</Note>}
    {w.faux.length ? <Replie titre={a.wrongLaws}><ul className="space-y-1">{w.faux.map((f, k) => <li key={k} className="line-through decoration-[var(--cerise)] decoration-2">{loiDite(r, f, w.ou)}</li>)}</ul></Replie> : null}
  </>;
}
function Clauses({ v }: { v: MatchView }) {
  const r = useR(), a = r.act, w = v.world as royaume.ContratView;
  return w.clauses.length ? <div><H>{a.contract}</H><ul className="mt-1.5 space-y-1.5">{w.clauses.map((x) => <li key={x.c} className={cn("border-l-[6px] pl-3 leading-snug", x.rayee && "opacity-60")} style={{ borderColor: x.de ? "var(--mandarine)" : "var(--lagune)" }}><b className={cn(x.rayee && "line-through decoration-[var(--cerise)] decoration-3")}>{r.clauses[x.c]![0]}</b> <span className="text-sm">({x.rayee ? a.struck : x.de === w.mine ? a.yours : a.theirs})</span><span className="block text-[0.95rem]">{r.clauses[x.c]![1]}</span></li>)}</ul></div> : null;
}
function Contrat({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.ContratView, eux = w.clauses.filter((x) => x.de !== w.mine), sobre = w.clauses.some((x) => x.c === "sobre" && !x.rayee), ardu = w.clauses.some((x) => x.c === "ardu" && !x.rayee);
  return <>
    {w.lui === null ? <Note>{a.noFoe}</Note> : <p className="r-titre text-xl">{w.mine === null ? v.seats[w.moi]!.short : r.play.you} {w.pts[w.moi]} - {w.pts[w.lui]} {v.seats[w.lui]!.short}</p>}
    {can && w.phase === "proposer" ? <><H>{a.clause}</H><Note>{a.clauseHint}</Note><Tuiles label={a.clause} touche={touche} cols="" list={w.offres.map((c) => ({ key: c, label: r.clauses[c]![0], note: r.clauses[c]![1], on: d?.clause === c, touche: { clause: c } }))} /></> : null}
    {w.phase === "proposer" ? null : <Clauses v={v} />}
    {can && w.phase === "signer" ? <>{!eux.length && w.lui !== null ? <Note>{v.variant === "aveugle" ? a.hidden : a.nothing}</Note> : null}<Tuiles touche={touche} list={[{ key: "signe", label: a.sign, note: a.signHint, on: d?.signe === true, touche: { signe: true } }, { key: "raye", label: a.strike, note: a.strikeHint(w.ratures), on: d?.signe === false, touche: { signe: false }, off: !w.ratures || (!eux.length && v.variant !== "aveugle") || w.lui === null }]} /></> : null}
    {can && w.phase === "duel" ? <SujetEtNiveau v={v} d={d} touche={touche} sujets={w.sujets} simple={a.gain(w.valeurs[0])} dure={a.gain(sobre ? w.valeurs[0] : w.valeurs[1] + (ardu ? 2 : 0))} /> : null}
  </>;
}
function Pari({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.PariView, s = useSujets(v), me = v.me === null ? null : w.joueurs[v.me]!, dit = num(d?.dit), mise = num(d?.mise) ?? 0;
  return <>
    {w.annonce || !me ? null : <Plaque>{me.dit === null ? a.noBid : <b>{a.stand(me.dit, me.faits)}</b>}</Plaque>}
    {can && w.annonce ? <><H>{a.bid}</H><Tuiles label={a.bid} touche={touche} cols={w.taille > 2 ? "grid-cols-3" : "grid-cols-2"} serre list={Array.from({ length: w.taille }, (_, k) => k + 1).map((n) => ({ key: String(n), label: <span className="r-titre text-2xl">{n}</span>, dit: a.bidN(n, w.taille), on: dit === n, touche: { dit: n } }))} />
      <H>{a.stake}</H><Tuiles label={a.stake} touche={touche} cols="grid-cols-5" serre list={Array.from({ length: w.maxMise }, (_, k) => ({ key: String(k), label: <span className="r-titre text-xl">{k + 1}</span>, dit: a.stakeN(k + 1), on: mise === k + 1, touche: { mise: k + 1 } }))} />
      <Note>{a.reserve(w.reserve - mise)}</Note>{dit === null ? null : <p className="font-bold">{a.worth(w.valeurs[dit]! * mise)}</p>}</> : null}
    {can && !w.annonce ? <><H>{a.subject}</H><Tuiles label={a.subject} touche={touche} cols="" list={s.opts(w.sujets, d, { note: (k) => `${[a.levels[0], a.levels[1], a.levels[2]][k]!}, ${a.bold(k)}` })} /></> : null}
    <Joueurs v={v} dit={(i) => { const x = w.joueurs[i]!; return `${x.dit === null ? "" : `${a.bidN(x.faits, x.dit)}, `}${a.gain(x.pts)}`; }} />
  </>;
}
function Createur({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.CreateurView, s = useSujets(v);
  const defi = (x: royaume.CreateurView["defis"][number]) => <>{s.court(x.t.subject)}, {a.levels[x.niveau - 1]}{x.piege === "simple" ? "" : `, ${r.pieges[x.piege]![0].toLowerCase()}`}</>, auteur = (de: number) => (de < 0 ? a.secretBy : de === v.me ? a.mine : a.by(v.seats[de]!.short));
  if (can && w.phase === "composer") { const niveau = num(d?.niveau) ?? 1, piege = (d?.piege as royaume.Piege | undefined) ?? "simple", total = royaume.budget(niveau, piege), part = num(d?.part) ?? 1; return <>
    <H>{a.build}</H><Note>{a.mustPass}</Note><Tuiles label={a.subject} touche={touche} cols="sm:grid-cols-3" list={s.opts(w.sujets, d)} />
    <H>{a.buildLevel}</H><Tuiles label={a.buildLevel} touche={touche} cols="grid-cols-3" serre list={a.levels.map((x, k) => ({ key: x, label: x, note: a.gain(royaume.budget(k + 1, piege)), on: niveau === k + 1, touche: { niveau: k + 1 } }))} />
    <H>{a.trap}</H><Tuiles label={a.trap} touche={touche} list={royaume.PIEGES.map((x, k) => ({ key: x, label: r.pieges[x]![0], note: r.pieges[x]![1], icone: PIEGE[k], on: piege === x, touche: { piege: x } }))} />
    <label className="block"><span className="r-titre text-lg">{a.share}</span><input type="range" min={1} max={total - 1} value={part} onChange={(e) => touche({ part: Number(e.target.value) })} aria-valuetext={a.shareN(part, total - part)} className="mt-2 block h-9 w-full accent-[var(--cerise)]" /><b>{a.shareN(part, total - part)}</b></label></>; }
  return <>
    {w.phase === "jouer" ? <>{can ? <H>{a.play}</H> : null}{w.defis.length ? null : <Note>{a.empty}</Note>}
      <Tuiles label={a.play} touche={touche} cols="" list={[...w.defis.map((x, k): Opt => ({ key: String(k), label: defi(x), note: `${auteur(x.de)}. ${w.joue.includes(k) ? a.done : `${a.gain(x.gain)}. ${a.passed(x.reussis)}`}`, icone: PIEGE[royaume.PIEGES.indexOf(x.piege)], on: d?.defi === k, touche: { defi: k }, off: !can || x.de === v.me || w.joue.includes(k) })), { key: "royal", label: a.royal, note: a.royalHint(w.royal), icone: COURONNE, on: d?.defi === -1, touche: { defi: -1 }, off: !can }]} /></> : null}
    {w.phase === "voter" ? <>{can ? <H>{a.vote}</H> : null}<Tuiles label={a.vote} touche={touche} cols="" list={[...w.defis.map((x, k): Opt => ({ key: String(k), label: defi(x), note: `${auteur(x.de)}. ${a.passed(x.reussis)}`, on: d?.voix === k, touche: { voix: k }, off: !can || x.de === v.me })), { key: "aucun", label: a.noVote, on: d?.voix === -1, touche: { voix: -1 }, off: !can }]} /></> : null}
    <Joueurs v={v} dit={(i) => a.gain(w.pts[i]!)} />
  </>;
}
function Inverse({ v, d, touche, can }: Panneau) {
  const r = useR(), a = r.act, w = v.world as royaume.InverseView, c = w.carte;
  return <>
    <Plaque><span className="block text-sm">{a.answerIs}</span><b className="r-titre text-2xl"><MathText>{c.reponse}</MathText></b></Plaque>
    {c.ask ? <Note><MathText>{c.ask}</MathText></Note> : null}
    <H>{a.which}</H><Tuiles label={a.which} touche={touche} cols="" list={c.questions.map((q, k) => ({ key: String(k), label: <MathText>{q}</MathText>, on: d?.q === k, touche: { q: k }, off: !can }))} />
    {w.suite > 1 ? <p className="font-bold">{a.streak(w.suite)}</p> : null}
    {w.passee ? <Replie titre={a.before}><p className="leading-snug"><MathText>{w.passee.question}</MathText>{r.colon}<b><MathText>{w.passee.reponse}</MathText></b></p></Replie> : null}
    <Joueurs v={v} dit={(i) => a.height(w.h[i]!)} />
  </>;
}
