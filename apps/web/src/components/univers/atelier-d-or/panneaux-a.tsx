"use client";
import { atelier } from "@p2/pedagogy/client";
import { useA } from "@/i18n/atelier-client";
import { cn } from "@/lib/cn";
import { Carreau, Client, Piece, Points, Voeu } from "./art";
import { list, monde, num } from "./choix";
import { Case, Dit, H, Liste, Note, Theme, Tx, commune, type Panneau } from "./pieces";

/** Les cases d'une création : numéro, légende fixe s'il y en a une, et l'étiquette posée. */
export function Cases({ plan, poses, on, pick, can, marks, fil }: { plan: atelier.PlanView; poses: readonly (number | null)[]; on: number | null; pick?: (c: number) => void; can: boolean; marks?: readonly boolean[] | null; fil?: readonly boolean[] }) {
  const t = useA(), role = (c: number) => (plan.forme === "probleme" ? t.roles[c]! : plan.forme === "expose" ? t.act.step(c + 1) : plan.cases[c]!);
  return <ol className="space-y-1.5">{plan.cases.map((_, c) => { const x = poses[c], body = <><span className="numero">{c + 1}</span><span className="min-w-0 flex-1"><small className="!mt-0"><Tx>{role(c)}</Tx></small>{x == null ? <span className="font-normal text-encre-3">{t.act.empty}</span> : <Tx>{plan.bac[x]!}</Tx>}</span>{fil?.[c] ? <i aria-hidden className="block h-1.5 w-8 rounded-full border border-[var(--bord)] bg-[var(--safran)]" /> : null}{marks ? <b className={marks[c] ? "text-[var(--jade)]" : "text-[var(--vermillon)]"}>{marks[c] ? "✓" : "✗"}<span className="sr-only">{marks[c] ? t.play.ok : t.play.ko}</span></b> : null}</>; return <li key={c}>{pick ? <Case on={on === c} off={!can} pick={() => pick(c)} className="w-full">{body}</Case> : <span className="alveole">{body}</span>}</li>; })}</ol>;
}
/** Étiquettes qui peuvent aller dans cette case : pour un problème, les questions d'un côté, les réponses de l'autre. */
const bacDe = (p: atelier.PlanView, c: number) => p.bac.map((_, i) => i).filter((i) => p.forme !== "probleme" || (c === 0 ? i < p.tete : i >= p.tete));

export function Defi({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "defi"), c = num(d.case);
  if (w.phase === "forme" || !w.plan) return <><Theme sujet={sujet(w.theme.subject, w.theme.notion)} /><H>{a.chooseForm}</H><div role="group" aria-label={a.chooseForm} className="grid gap-2">{atelier.FORMES.map((f, i) => <Case key={f} on={d.forme === i} off={!can} pick={() => met({ forme: i })}><span>{t.formes[f]![0]}<small>{t.formes[f]![1]}</small></span></Case>)}</div></>;
  const p = w.plan, poses = w.cases.map((x) => x?.p ?? null);
  return <>
    <Theme sujet={sujet(p.subject, p.notion)} /><Note><Tx>{p.ask}</Tx></Note>
    <p className="font-bold" aria-live="polite">{w.sonne === null ? a.noRing : w.sonne === p.cases.length ? a.full : a.rings(w.sonne, p.cases.length)}</p>
    <Cases plan={p} poses={poses} on={c} pick={(x) => met({ case: x })} can={can} fil={w.cases.map((x) => !!x?.fil)} />
    {c === null ? null : <><H>{a.label}</H><div role="group" aria-label={a.label} className="grid gap-1.5">{bacDe(p, c).map((i) => <Case key={i} on={d.piece === i} off={!can} pick={() => met({ piece: i })}><span><Tx>{p.bac[i]!}</Tx></span></Case>)}</div></>}
    {v.variant === "tout-au-fil" ? null : <label className="alveole"><input type="checkbox" checked={d.fil === true} disabled={!can} onChange={(e) => met({ fil: e.target.checked })} /><span>{a.wire}<small>{a.wireHint}</small></span></label>}
  </>;
}

export function Championnat({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "championnat"), cases = list(d.cases), au = num(d.au) ?? 0, p = w.plan, r = w.rival === null ? null : v.seats[w.rival]!;
  const pose = (i: number) => { const n = [...cases]; n[au] = i; const vide = n.findIndex((x) => x === null); met({ cases: n, au: vide >= 0 ? vide : au }); };
  return <>
    <p className="filigrane text-lg">{a.tourOf(w.tour, w.tours)}. {r ? a.against(r.short) : a.alone}</p>
    <Theme sujet={sujet(p.subject, p.notion)} /><Note><Tx>{p.ask}</Tx></Note>
    <p className="font-bold">{w.essai > 1 ? a.retouch : a.first}{w.mienne ? `. ${a.rings(w.mienne.n, p.cases.length)} ${a.keepBest}` : ""}</p>
    <Cases plan={p} poses={cases} on={au} pick={(x) => met({ au: x })} can={can} />
    <H>{a.label}</H><div role="group" aria-label={a.label} className="grid gap-1.5">{bacDe(p, au).map((i) => <Case key={i} on={cases[au] === i} off={!can} pick={() => pose(i)}><span><Tx>{p.bac[i]!}</Tx></span></Case>)}</div>
    {w.corrige ? <details><summary className="lien cursor-pointer">{a.lastTour}</summary><Note><Tx>{w.corrige.plan.ask}</Tx></Note><Cases plan={w.corrige.plan} poses={w.corrige.bon.map((x) => (x === null ? null : w.corrige!.plan.bac.indexOf(x)))} on={null} can={false} /></details> : null}
    <Note>{a.seasonOf(w.saison.semaine, w.saison.semaines)}. {a.tier(t.mots[`palier-${w.palier}`]!)}.</Note>
  </>;
}

export function Panier({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "panier"), n = num(d.notion);
  return <>
    <H n={1}>{a.basket}</H><div role="group" aria-label={a.pickTopic} className="grid gap-1.5 sm:grid-cols-2">{w.panier.map((x, i) => <Case key={i} on={n === i} off={!can || x.servie} pick={() => met({ notion: i })}><span className="numero">{i + 1}</span><span className="min-w-0"><Tx>{x.notion}</Tx><small>{sujet(x.subject)}{x.servie ? `, ${a.served}${x.by === null ? "" : ` (${v.seats[x.by]!.me ? t.play.you : v.seats[x.by]!.short})`}` : ""}</small></span></Case>)}</div>
    <H n={2}>{a.pieces}</H><div role="group" aria-label={a.pieces} className="grid gap-1.5">{w.pieces.map((x, i) => { const no = n !== null && w.refus.some(([p, k]) => p === i && k === n); return x.pris !== null ? null : <Case key={i} on={d.piece === i} off={!can} pick={() => met({ piece: i })}><span className="numero">{i + 1}</span><span className="min-w-0"><Dit c={x} q={x.ask} />{no ? <small className="text-[var(--vermillon)]">{a.refused}</small> : null}</span></Case>; })}</div>
  </>;
}

export function Commentee({ o, fausses = [], hors = [] }: { o: atelier.JuryView["oeuvre"]; fausses?: number[]; hors?: number[] }) {
  const t = useA(), a = t.act, q = commune(o.dits);
  return <div className="grid gap-4 sm:grid-cols-2"><div><h3 className="text-lg">{a.says}</h3>{q ? <Note><Tx>{q}</Tx></Note> : null}<ol className="mt-1 space-y-1.5">{o.dits.map((x, i) => <li key={i} className="flex gap-2"><span className="numero">{i + 1}</span><span className="pt-0.5"><Dit c={x} q={q ? null : x.ask} />{fausses.includes(i) ? <b className="ml-2 text-[var(--vermillon)]">{a.wrongOne}</b> : null}{hors.includes(i) ? <b className="ml-2 text-[var(--prune)]">{a.offTopic}</b> : null}</span></li>)}</ol></div>
    <div><h3 className="text-lg">{a.method}</h3><Note><Tx>{o.ask}</Tx></Note><ol className="mt-1 space-y-1">{o.etapes.map((x, i) => <li key={i} className="flex gap-2"><span className="numero">{i + 1}</span><span className="pt-0.5 leading-snug"><Tx>{x}</Tx></span></li>)}</ol></div></div>;
}
export function Jury({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "jury"), notes = list(d.notes), c = w.corrige;
  return <>
    <Theme sujet={sujet(w.oeuvre.subject, w.oeuvre.notion)} /><Commentee o={w.oeuvre} />
    <div className="grid gap-3 sm:grid-cols-3">{t.criteres.map(([x, y], i) => <div key={x} role="group" aria-label={x}><p className="filigrane text-lg leading-tight">{x}</p><p className="min-h-8 text-sm leading-tight text-encre-2">{y}</p><div className="mt-1 flex gap-1">{[0, 1, 2, 3].map((n) => <button key={n} type="button" className="touche flex-1" aria-pressed={notes[i] === n} disabled={!can} onClick={() => met({ note: [i, n] })}>{n}</button>)}</div></div>)}</div>
    {v.me === null ? null : <Note>{a.par(w.points[v.me]!, w.par)}</Note>}
    {c ? <details><summary className="lien cursor-pointer">{a.lastWork}{t.colon}{c.notion}</summary><p className="font-bold">{a.masters} {c.vrai.join(", ")}{c.moi ? `. ${a.you} ${c.moi.join(", ")}` : ""}</p><div className="mt-2"><Commentee o={c} fausses={c.fausses} hors={c.horsSujet} /></div></details> : null}
  </>;
}

type Pose = { carte: atelier.Carte; eclat: number };
export const Oeuvre = ({ poses }: { poses: readonly (Pose | null)[] }) => { const t = useA(), q = commune(poses.map((x) => x?.carte)); return <ol className="space-y-1.5">{q ? <li className="text-[0.8rem] text-encre-2"><Tx>{q}</Tx></li> : null}{poses.map((x, i) => <li key={i} className="leading-snug">{x ? <><Dit c={x.carte} q={q ? null : x.carte.ask} /> <span className="ml-1 inline-block align-middle"><Points n={x.eclat} sur={3} /></span><span className="sr-only">{t.act.shines(x.eclat)}</span></> : <span className="text-encre-3">{t.act.nothing}</span>}</li>)}</ol>; };
function Cartes({ choix, d, met, can, title }: { choix: readonly Pose[]; d: Panneau["d"]; met: Panneau["met"]; can: boolean; title: string }) {
  const t = useA(), q = commune(choix.map((x) => x.carte));
  return <><H>{title}</H>{q ? <Note><Tx>{q}</Tx></Note> : null}<div role="group" aria-label={title} className="grid gap-2">{choix.map((x, i) => <Case key={i} on={d.carte === i} off={!can} pick={() => met({ carte: i })}><span className="min-w-0 flex-1"><Dit c={x.carte} q={q ? null : x.carte.ask} /><small className="mt-1 flex items-center gap-2"><Points n={x.eclat} sur={3} />{t.act.shines(x.eclat)}</small></span></Case>)}</div></>;
}
const Motifs = ({ d, met, can }: Pick<Panneau, "d" | "met" | "can">) => { const t = useA(); return <><H n={2}>{t.act.because}</H><Liste label={t.act.because} options={t.motifs} value={num(d.motif)} pick={(i) => met({ motif: i })} can={can} cols="grid-cols-3" /></>; };
export function Duel({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "duel"), b = w.bilan;
  return <>
    <Theme sujet={sujet(w.theme.subject, w.theme.notion)} />
    {w.phase === "vote" ? (w.vote ? <><H n={1}>{a.voteFor}</H><div role="group" aria-label={a.voteFor} className="grid gap-2 sm:grid-cols-2">{w.vote.oeuvres.map((o, i) => <Case key={i} on={d.vote === i} off={!can} pick={() => met({ vote: i })} className="!items-start"><span className="min-w-0 font-normal"><b className="filigrane mb-1 block text-lg">{i ? a.workB : a.workA}</b><Oeuvre poses={o} /></span></Case>)}</div><Motifs d={d} met={met} can={can} /></> : <Note>{a.noVote}</Note>)
      : w.choix.length ? <Cartes choix={w.choix} d={d} met={met} can={can} title={a.choosePiece(w.step)} /> : null}
    {b ? <p className="leading-snug">{a.lastDuel(b.moi, b.lui)}{b.motif === null ? "" : ` ${a.liked(t.motifs[b.motif]!)}`}</p> : null}
    {w.mienne.some(Boolean) ? <details open={w.phase === "pose"}><summary className="lien cursor-pointer">{a.mine}</summary><Oeuvre poses={w.mienne} /></details> : null}
  </>;
}
export function GrandDuel({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "grand");
  return <>
    <p className="filigrane text-xl">{w.phase === "qualif" ? a.trial : w.cote === null ? a.inHall : a.onStage(a.sides[w.cote]!)}</p>
    {w.phase === "qualif" ? <Note>{w.tenant ? a.holder : a.trialHint}</Note> : null}<Theme sujet={sujet(w.theme.subject, w.theme.notion)} />
    {w.choix.length ? <Cartes choix={w.choix} d={d} met={met} can={can} title={w.phase === "qualif" ? a.pieces : a.acte(w.acte, w.actes)} /> : null}
    {w.scene.length ? <>{w.cote === null && v.me !== null ? <H n={1}>{a.support}</H> : null}<div role="group" aria-label={a.support} className="grid gap-2 sm:grid-cols-2">{w.scene.map((x, i) => { const body = <span className="min-w-0 flex-1 font-normal"><b className="filigrane mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-lg"><span style={{ color: i ? "#0b6f73" : "#b8402a" }}>{t.mots[i ? "turquoise" : "corail"]}</span>{v.variant === "voix-cachees" && w.vainqueur === null ? null : <span className="text-base">{a.voices(x.voix)}</span>}</b>{x.poses.length ? <Oeuvre poses={x.poses} /> : <span className="text-encre-3">{a.notYet}</span>}</span>; return w.cote === null && can ? <Case key={i} on={d.soutien === i} pick={() => met({ soutien: i })} className="!items-start">{body}</Case> : <div key={i} className="alveole !items-start">{body}</div>; })}</div></> : null}
    {w.scene.length && w.cote === null && v.me !== null ? <><Motifs d={d} met={met} can={can} /><Note>{a.hallGoal(w.mes.points, w.mes.but)}</Note></> : null}
  </>;
}

export function Commande({ v, d, met, can }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "commande"), posees = w.etagere.flatMap((x, i) => (x.etat === "posee" ? [i] : [])), total = posees.reduce((n, i) => n + w.etagere[i]!.taille, 0);
  const detail = (x: (typeof w.etagere)[number]) => `${a.size(x.taille)}, ${t.teintes[x.teinte]}, ${t.galbes[x.galbe]}`;
  return <>
    <div className="flex items-end gap-4"><Client i={w.client} humeur={w.livre !== null ? "joie" : undefined} className="w-20 shrink-0" /><div className="min-w-0"><H>{a.wishes}</H><ul className="mt-1 space-y-1">{w.voeux.map((x, i) => <li key={i} className={cn("flex items-center gap-2 leading-tight", x.ok ? "font-bold text-[var(--jade)]" : "")}><Voeu k={x.k} n={x.n} className="w-7 shrink-0" />{t.voeu[x.k]!(x.n)}<span aria-hidden>{x.ok ? "✓" : ""}</span></li>)}</ul></div></div>
    {w.livre !== null ? <p className="font-bold">{a.delivered}</p> : null}
    <H n={1}>{a.shelf}</H><Note>{a.harder}</Note>
    <div role="group" aria-label={a.shelf} className="grid gap-1.5 sm:grid-cols-2">{w.etagere.map((x, i) => x.etat === "posee" ? null : <Case key={i} on={d.pose === i} off={!can || x.etat === "cassee"} pick={() => met({ pose: i })}><span className={["w-7", "w-9", "w-11"][x.taille - 1]}><Piece t={x.teinte} g={x.galbe} fele={x.etat === "cassee"} /></span><span className="min-w-0 flex-1"><Dit c={x.carte} q={x.carte.ask} /><small>{detail(x)}{x.etat === "cassee" ? `, ${a.broken}` : ""}</small></span></Case>)}</div>
    {posees.length ? <><H n={2}>{a.takeOut}</H><div role="group" aria-label={a.takeOut} className="flex flex-wrap gap-1.5"><Case on={num(d.ote) === null} off={!can || posees.length >= w.places} pick={() => met({ ote: null })}>{a.keepAll}</Case>{posees.map((i) => { const x = w.etagere[i]!; return <Case key={i} on={d.ote === i} off={!can} pick={() => met({ ote: i })} label={`${a.takeOut}${t.colon}${x.carte.left} ${x.carte.right}, ${detail(x)}`}><Piece t={x.teinte} g={x.galbe} className="w-8" /><small className="!text-[0.8rem]">{detail(x)}</small></Case>; })}</div></> : null}
    <Note>{a.bench}{t.colon}{a.room(posees.length, w.places)}{posees.length ? `, ${a.size(total)}` : ""}.</Note>
  </>;
}

export function Consigne({ v, d, met, can, sujet }: Panneau) {
  const t = useA(), a = t.act, w = monde(v, "consigne"), c = num(d.case), te = num(d.teinte), g = num(d.galbe);
  const avec = c !== null && te !== null && g !== null ? atelier.conformes(w.consigne, w.vitrail.map((x, i) => (i === c ? { teinte: te, galbe: g } : x))).filter(Boolean).length : null, fits = w.conformes.filter(Boolean).length;
  return <>
    <div className={cn("plaquette px-4 py-2.5", w.nouvelle ? "eclot" : "")}><p className="text-sm">{w.nouvelle ? a.newBrief : a.brief}</p><p className="filigrane text-xl leading-tight">{t.consigne[w.consigne.k]!(w.consigne.n)}</p><p className="mt-1 text-sm">{w.reste === null ? a.lastBrief : a.changesIn(w.reste)}{w.suivante ? ` ${a.nextBrief}${t.colon}${t.consigne[w.suivante.k]!(w.suivante.n)}` : ""}</p></div>
    {v.me === null ? null : <><H n={1}>{a.tiles}</H><div role="group" aria-label={a.tiles} className="grid grid-cols-5 gap-1.5">{w.vitrail.map((x, i) => <button key={i} type="button" aria-pressed={c === i} disabled={!can} onClick={() => met({ case: i })} aria-label={`${a.tile(i + 1)}${t.colon}${x ? `${t.teintes[x.teinte]}, ${t.galbes[x.galbe]}` : a.empty}`} className="alveole !min-h-0 !justify-center !p-1">{x ? <Carreau t={x.teinte} g={x.galbe} className="w-full" /> : <span className="grid aspect-square w-full place-items-center font-normal text-encre-3">{i + 1}</span>}</button>)}</div>
      <Note>{avec === null ? a.fits(fits) : a.would(avec)}</Note>
      <H n={2}>{a.colour}</H><div role="group" aria-label={a.colour} className="grid gap-1.5 sm:grid-cols-2">{w.teintes.map((x, i) => <Case key={i} on={te === i} off={!can} pick={() => met({ teinte: i })}><i aria-hidden className="block size-7 shrink-0 rounded-md border-2 border-[var(--bord)]" style={{ background: ["#1f4fd8", "#e8452c", "#12a17e", "#f5b81f"][i] }} /><span className="min-w-0">{sujet(x.subject)}<small>{t.teintes[i]}, <Tx>{x.notion}</Tx></small></span></Case>)}</div>
      <H n={3}>{a.shape}</H><div role="group" aria-label={a.shape} className="grid grid-cols-3 gap-1.5">{t.galbes.map((x, i) => <Case key={x} on={g === i} off={!can} pick={() => met({ galbe: i })}><Piece t={te ?? 3} g={i} className="w-8" />{x}</Case>)}</div></>}
  </>;
}
