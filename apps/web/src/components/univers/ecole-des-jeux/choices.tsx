"use client";
import type { ReactNode } from "react";
import { ecole } from "@p2/pedagogy/client";
import { embleme } from "@p2/game/src/ecole-des-jeux/emblemes";
import { G, svg } from "@p2/game/src/ecole-des-jeux/gravure";
import { MathText } from "@/components/learning/math-text";
import { mets, type EcoleTextes } from "@/i18n/ecole";
import { useE } from "@/i18n/ecole-client";
import { insecables } from "@/i18n/typographie";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Art, Visage } from "./art";
import { pl } from "./narration";
import { coutEffort, monte, plafondProjet, somme, type Draft } from "./choix";

type P<W> = { v: MatchView; w: W; d: Record<string, unknown>; set: (d: Draft) => void; t: EcoleTextes; nom: (i: number) => string; mat: (code: string) => string; sujet: (s: { topic: string; subject: string }) => string };
export type Opt = { key: string; label: string; note?: string; on: boolean; choice: Draft; off?: boolean; icone?: string; tete?: MatchView["seats"][number]; ton?: "vrai" | "faux" };

/** Des jetons à toucher : un choix parmi plusieurs. */
export function Jetons({ list, set, label, large, trois }: { list: Opt[]; set: (d: Draft) => void; label: string; large?: boolean; /** Trois mots courts : sur une ligne, même au téléphone. */ trois?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cn("grid gap-2", large ? "grid-cols-1" : trois ? "grid-cols-3 [&_.jeton]:!px-2 sm:[&_.jeton]:!px-3" : "grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]")}>
      {list.map((o) => <button key={o.key} type="button" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choice)} className={cn("jeton", o.ton)}>{o.tete ? <Visage look={o.tete.look} className="w-9 shrink-0" /> : o.icone ? <Art svg={svg(48, 48, embleme(o.icone, o.on ? G.or : G.encre, o.on ? G.vert : G.craie, o.on ? G.craie : G.prune))} className="w-8 shrink-0" /> : null}<span className="min-w-0">{o.label}{o.note ? <span className="note">{o.note}</span> : null}</span></button>)}
    </div>
  );
}
/** Une quantité : au doigt sur la réglette, ou pas à pas. */
export function Dose({ id, label, value, min, max, pas = 1, set, unite = "", t }: { id: string; label: string; value: number; min: number; max: number; pas?: number; set: (n: number) => void; unite?: string; t: EcoleTextes }) {
  const hi = Math.max(min, max), to = (n: number) => set(Math.max(min, Math.min(hi, n)));
  return (
    <div className="dose">
      <label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unite}</output>
      <button type="button" aria-label={`${label}${t.colon}${t.a.moins}`} disabled={value <= min} onClick={() => to(value - pas)}>−</button>
      <input id={id} type="range" min={min} max={hi} step={1} value={value} disabled={hi <= min} onChange={(e) => { const n = Number(e.target.value); to(n >= hi ? hi : n <= min ? min : Math.round(n / pas) * pas); }} />
      <button type="button" aria-label={`${label}${t.colon}${t.a.plus}`} disabled={value >= hi} onClick={() => to(value + pas)}>+</button>
    </div>
  );
}
/** Une affirmation de cours, imprimée sur carton. `su` : ce que le joueur en sait déjà. */
export function Enonce({ e, su, t, children }: { e: ecole.Enonce; su?: boolean; t: EcoleTextes; children?: ReactNode }) {
  return (
    <div className="carton">
      <p className="text-sm text-encre-2"><MathText>{e.ask}</MathText></p>
      <p className="mt-1 text-lg leading-snug"><b><MathText>{e.left}</MathText></b>{t.colon}<b className="text-[var(--prune)]"><MathText>{e.dit}</MathText></b></p>
      {su === undefined ? null : <p className={cn("cachet", su ? "vrai" : "faux")}>{su ? t.mots.vrai : t.mots.faux}</p>}
      {children}
    </div>
  );
}
const Dit = ({ titre, sous, children }: { titre: string; sous?: string; children?: ReactNode }) => <div className="dit"><p className="titre text-xl">{titre}</p>{sous ? <p className="font-bold">{sous}</p> : null}{children ? <p className="leading-snug">{children}</p> : null}</div>;
const Aide = ({ children }: { children: ReactNode }) => <p className="leading-snug">{children}</p>;
const Fait = ({ children }: { children: ReactNode }) => <p className="border-l-4 border-[var(--laiton)] pl-3 leading-snug">{children}</p>;
const niveaux = (t: EcoleTextes, d: Record<string, unknown>, k: string, note: (n: 1 | 2 | 3) => string, list: readonly (1 | 2 | 3)[] = [1, 2, 3]): Opt[] => list.map((n) => ({ key: `n${n}`, label: t.a.niveaux[n - 1]!, note: note(n), on: d[k] === n, choice: { ...d, [k]: n } }));
const dec = (t: EcoleTextes, n: number) => String(n).replace(".", t.mots.decimale!);

/** Trois offres sur une même bourse : monter l'une réduit ce qui reste pour les autres. */
function Offres({ offres, noms, budget, min, set, t, pas = 5 }: { offres: number[]; noms: { titre: string; note: string }[]; budget: number; min?: number[]; set: (o: number[]) => void; t: EcoleTextes; pas?: number }) {
  const left = budget - somme(offres);
  return <div className="space-y-3"><p className="font-bold">{mets(t.a.reste, { n: left })}</p>{noms.map((x, l) => <div key={l}><Dose id={`offre${l}`} label={x.titre} value={offres[l]!} min={min?.[l] ?? 0} max={offres[l]! + left} pas={pas} t={t} set={(n) => set(n > offres[l]! ? monte(offres, l, budget, n - offres[l]!) : offres.map((y, i) => (i === l ? n : y)))} /><p className="text-sm leading-snug text-encre-2">{x.note}</p></div>)}</div>;
}

// ───────── les quinze modes ─────────

function Table({ w, d, set, t, sujet }: P<ecole.TableView>) {
  const me = w.camps[w.mine ?? 0]!, foe = w.camps[1 - (w.mine ?? 0)]!;
  if (w.phase === "engager") return <><Fait>{t.a.sujet}{t.colon}<b>{sujet(w.sujet)}</b>. {w.final ? t.a.finale : ""}</Fait><Dose id="mise" label={t.a.engage} value={Number(d.mise)} min={me.min} max={me.max} pas={5} t={t} set={(mise) => set({ ...d, mise })} /><Jetons trois label={t.a.niveau} set={set} list={niveaux(t, d, "niveau", (n) => `×${dec(t, w.cotes[n - 1]!)}`)} /><Aide>{t.a.tableAide}</Aide></>;
  return <><Fait>{mets(t.a.tableFace, { a: me.offre!.mise, b: t.a.niveaux[me.offre!.niveau - 1]!.toLowerCase(), c: foe.offre!.mise, d: t.a.niveaux[foe.offre!.niveau - 1]!.toLowerCase() })}</Fait><Jetons large label={t.play.list} set={set} list={ecole.GESTES.map((g) => ({ key: g, label: t.a.gestes[g]!, note: mets(t.a.gestesNote[g]!, { n: g === "relancer" ? w.relance : w.retrait }), on: d.geste === g, choice: { geste: g } }))} /></>;
}
function Bluff({ v, w, d, set, t, nom }: P<ecole.BluffView>) {
  const me = v.me!, others = v.seats.filter((s) => s.i !== me), avis = (d.avis as number[] | undefined) ?? [];
  if (w.phase === "annonce") return <><Enonce e={w.moi!.carte} su={w.moi!.vrai} t={t} /><Aide>{t.a.annonceAide}</Aide><Jetons label={t.a.annonce} set={set} list={[true, false].map((x) => ({ key: String(x), label: x ? t.a.annonceVraie : t.a.annonceFausse, note: x === w.moi!.vrai ? t.a.franc : t.a.bluff, on: d.dit === x, choice: { ...d, dit: x }, ton: x ? "vrai" : "faux" }))} /><Dose id="mise" label={t.a.engage} value={Number(d.mise)} min={0} max={w.miseMax} pas={5} t={t} set={(mise) => set({ ...d, mise })} /></>;
  const dit = (i: number) => `${t.a.annonce}${t.colon}${w.cartes[i]!.dit ? t.mots.vrai : t.mots.faux}, ${w.cartes[i]!.mise} ${t.end.jetons}`;
  if (w.phase === "enquete") return <><Aide>{t.a.enqueteAide}</Aide><Jetons label={t.a.qui} set={set} list={others.map((s) => ({ key: String(s.i), label: s.short, note: dit(s.i), on: d.cible === s.i, choice: { cible: s.i }, tete: s }))} />{typeof d.cible === "number" ? <Enonce e={w.cartes[d.cible]!.carte} t={t} /> : null}</>;
  return (
    <><Aide>{t.a.verdictAide}</Aide>
      <ul className="space-y-3">{others.map((s) => { const c = w.cartes[s.i]!, put = (x: number) => { const l = [...avis]; l[s.i] = x; set({ ...d, avis: l, ...(x === -1 ? (d.cible === s.i ? { cible: undefined } : {}) : typeof d.cible === "number" ? {} : { cible: s.i }) }); }; return <li key={s.i}><Enonce e={c.carte} su={w.moi!.su[s.i]} t={t}><p className="mt-2 flex items-center gap-2 text-sm font-bold"><Visage look={s.look} className="w-8" />{s.short}, {dit(s.i)}</p>
        <div role="group" aria-label={s.short} className="mt-2 flex flex-wrap gap-2">{([[1, t.a.crois, "vrai"], [0, t.a.accuse, "faux"], [-1, t.a.passe, ""]] as const).map(([x, l, ton]) => <button key={x} type="button" aria-pressed={avis[s.i] === x} onClick={() => put(x)} className={cn("jeton petit", ton)}>{l}</button>)}{avis[s.i] !== -1 ? <button type="button" aria-pressed={d.cible === s.i} onClick={() => set({ ...d, cible: s.i })} className="jeton petit">{t.a.viser}</button> : null}</div></Enonce></li>; })}</ul>
      {typeof d.cible === "number" ? <Dose id="mise" label={mets(t.a.miseSur, { a: nom(d.cible) })} value={Number(d.mise)} min={0} max={w.miseMax} pas={5} t={t} set={(mise) => set({ ...d, mise })} /> : null}</>
  );
}
function Main({ w, d, set, t, mat }: P<ecole.MainView>) {
  const h = w.moi!;
  return <><Fait>{mets(t.a.mainFait, { a: t.mots[`fig-${h.figure}`]!, n: h.total })}</Fait>
    <Jetons label={t.a.sceller} set={set} list={h.cartes.map((c, i) => ({ key: `c${i}`, label: `${c.v}, ${mat(w.familles[c.f]!.subject)}`, note: h.scelle[i] ? t.a.scellee : mets(t.a.scellerNote, { a: w.familles[c.f]!.topic || mat(w.familles[c.f]!.subject) }), on: d.carte === i && d.geste !== "coucher", off: !!h.scelle[i], choice: { ...d, carte: i, geste: d.geste === "coucher" ? undefined : d.geste } }))} />
    <Jetons large label={t.play.list} set={set} list={(["suivre", "relancer", "coucher"] as const).map((g) => ({ key: g, label: t.a.main[g]!, note: mets(t.a.mainNote[g]!, { n: g === "coucher" ? 0 : w.couts[g] }), on: d.geste === g, choice: { ...d, geste: g } }))} />
    <details><summary className="lien">{t.a.figures}</summary><ul className="mt-1 columns-2 text-sm">{ecole.FIGURES.map((f) => <li key={f}>{t.mots[`fig-${f}`]}{t.colon}<b>{ecole.POINTS[f]}</b></li>)}</ul></details></>;
}
function Dettes({ w, d, set, t, sujet }: P<ecole.DettesView>) {
  const me = w.moi!, loan = Number(d.emprunt ?? 0), top = plafondProjet(w, loan), act = d.act as string | undefined, borrow = (k: number) => set({ ...d, emprunt: k, somme: Math.min(Number(d.somme ?? 0), plafondProjet(w, k)) });
  return <>
    <Jetons label={t.a.agir} set={set} list={[...w.projets.map((p, i): Opt => ({ key: `p${i}`, label: sujet(p), note: mets(t.a.projetNote, { a: t.a.niveaux[p.niveau - 1]!.toLowerCase(), b: p.gain, c: p.perte }), on: act === "projet" && d.projet === i, off: i === 2 && me.tutelle, choice: { ...d, act: "projet", projet: i } })),
      ...me.prets.flatMap((p, i): Opt[] => [{ key: `m${i}`, label: t.a.mission, note: mets(t.a.pretNote, { n: p.reste, a: p.retard ? t.mots.retard! : mets(t.a.echeance, { n: p.echeance }) }), on: act === "mission" && d.pret === i, choice: { ...d, act: "mission", pret: i } }, ...(p.repris ? [] : [{ key: `r${i}`, label: t.a.renegocier, note: t.a.renegocierNote, on: act === "renegocier" && d.pret === i, choice: { ...d, act: "renegocier", pret: i } }])])]} />
    {act === "projet" ? <Dose id="somme" label={t.a.placer} value={Math.min(top, Number(d.somme))} min={0} max={top} pas={5} t={t} set={(x) => set({ ...d, somme: x })} /> : null}
    {me.tutelle ? <Fait>{t.a.tutelle}</Fait> : me.peut ? <details open={loan > 0}><summary className="lien">{t.a.emprunter}</summary><div className="mt-2"><Jetons label={t.a.emprunter} set={(x) => borrow(Number((x as { emprunt: number }).emprunt))} list={[{ key: "0", label: t.a.sansPret, on: !loan, choice: { emprunt: 0 } }, ...w.contrats.map((c, i): Opt => ({ key: String(i + 1), label: mets(t.a.recevoir, { n: c.capital }), note: mets(t.a.rendre, { n: c.du, a: w.round + c.delai }), on: loan === i + 1, choice: { emprunt: i + 1 } }))]} /></div></details> : <Fait>{t.a.assezPrets}</Fait>}
  </>;
}
function Conseil({ v, w, d, set, t }: P<ecole.ConseilView>) {
  const me = w.moi!, prog = (i: number) => (w.joueurs[i]!.programme ? `${t.a.promet}${t.colon}${t.mots[`loi-${w.joueurs[i]!.programme}`]}` : ""), seat = (i: number, k: string, note: string, off = false): Opt => ({ key: String(i), label: v.seats[i]!.short, note, on: d[k] === i, choice: { [k]: i }, tete: v.seats[i], off });
  if (w.phase === "vote") return <><Aide>{t.a.voteAide}</Aide><Jetons label={t.a.voter} set={set} list={w.candidats.map((i) => seat(i, "vote", prog(i), i === v.me && w.candidats.length > 1))} /></>;
  if (w.phase === "motion") return <><Aide>{t.a.motionAide}</Aide><Jetons large label={t.a.motion} set={set} list={[true, false].map((x) => ({ key: String(x), label: x ? t.a.motionPour : t.a.motionContre, on: d.motion === x, choice: { motion: x }, off: x && me.role === "presidence" }))} /></>;
  if (w.phase === "pouvoir") {
    if (me.role === "presidence" && w.lois.length) return <>{w.promesse ? <Fait>{mets(t.a.promesse, { a: t.mots[`loi-${w.promesse}`]!, n: w.bareme.parjure })}</Fait> : null}<Jetons large label={t.a.loi} set={set} list={w.lois.map((l) => ({ key: l, label: t.mots[`loi-${l}`]!, note: t.lois[l], on: d.loi === l, choice: { loi: l }, icone: l }))} /></>;
    if (me.role === "conseil") return <><Aide>{t.a.soutienAide}</Aide><Jetons label={t.a.soutenir} set={set} list={v.seats.filter((s) => s.i !== v.me).map((s) => seat(s.i, "soutien", `${w.joueurs[s.i]!.prestige} ${t.end.prestige}`))} /></>;
    return <Dit titre={t.a.etude}>{t.a.etudeNote}</Dit>;
  }
  return <>{w.loi ? <Fait><b>{t.mots[`loi-${w.loi}`]}</b>{t.colon}{t.lois[w.loi]}</Fait> : null}<Aide>{t.a.defiAide}</Aide><Jetons label={t.a.defier} set={set} list={[...me.cibles.map((i) => seat(i, "defi", mets(t.a.rang, { n: w.joueurs[i]!.rang + 1 }))), { key: "garde", label: t.a.garder, note: t.a.garderNote, on: d.garde === true, choice: { garde: true } }]} /></>;
}
function Revolution({ v, w, d, set, t, sujet }: P<ecole.RevolutionView>) {
  const ban = (b: number) => t.mots[`ban-${b}`]!;
  if (w.choix) return <><Aide>{t.a.banniereAide}</Aide><Jetons label={t.a.banniere} set={set} list={w.effectifs.map((_, b) => ({ key: String(b), label: ban(b), icone: ["soleil", "vague", "epine"][b], on: d.banniere === b, choice: { banniere: b } }))} /></>;
  const go = d.banniere as number | undefined;
  return <><Fait>{w.cible !== null ? mets(t.a.menace, { a: t.mots[`lieu-${w.cible}`]! }) : ""} {w.ouvert ? t.a.palaisOuvert : t.a.palaisFerme}</Fait>
    <Jetons label={t.play.list} set={set} list={w.lieux.map((l, i) => ({ key: String(i), label: t.mots[`lieu-${i}`]!, note: `${l.tenu === null ? t.a.gardes : l.tenu === w.ma ? t.a.defendre : ban(l.tenu)}, ${l.pv}/${l.max}, ${sujet(l)}`, on: d.at === i, off: l.ferme, choice: { ...d, at: i } }))} />
    <details open={go !== undefined}><summary className="lien">{t.a.changer}</summary><p className="my-2 text-sm">{mets(t.a.changerNote, { n: Math.floor(w.joueurs[v.me!]!.pouvoir / 2) })}</p><Jetons label={t.a.changer} set={set} list={[{ key: "non", label: mets(t.a.rester, { a: ban(w.ma!) }), on: go === undefined, choice: { at: d.at } }, ...w.effectifs.flatMap((n, b): Opt[] => (b === w.ma ? [] : [{ key: String(b), label: ban(b), note: pl(t, t.a.membres, n), on: go === b, choice: { ...d, banniere: b } }]))]} /></details></>;
}
function Mensonges({ w, d, set, t, nom }: P<ecole.MensongesView>) {
  const liste = (d.liste as boolean[] | undefined) ?? [], said = (i: number) => w.temoins.filter((x) => x.at === i);
  const tete = <Fait>{w.combien === null ? t.a.combienCache : mets(w.combien > 1 ? t.a.combienN : t.a.combienUn, { n: w.combien })}</Fait>, aide = <Aide>{t.a[w.phase === "verifier" ? "verifierAide" : w.phase === "temoigner" ? "temoignerAide" : "denoncerAide"]}</Aide>;
  return <>{tete}{aide}
    <ul className="space-y-2.5">{w.table.map((e, i) => { const on = w.phase === "denoncer" ? !!liste[i] : d.at === i, press = () => set(w.phase === "denoncer" ? { liste: w.table.map((_, k) => (k === i ? !liste[k] : !!liste[k])) } : w.phase === "temoigner" ? { at: i, ...(typeof d.dit === "boolean" ? { dit: d.dit } : {}) } : { at: i }); return <li key={i}><button type="button" aria-pressed={on} onClick={press} className={cn("carton touche w-full text-left", on && (w.phase === "denoncer" ? "barre" : "choisi"))}><span className="block text-sm text-encre-2"><MathText>{e.ask}</MathText></span><span className="block text-lg leading-snug"><b><MathText>{e.left}</MathText></b>{t.colon}<b className="text-[var(--prune)]"><MathText>{e.dit}</MathText></b></span>{w.su[i] === undefined ? null : <span className={cn("cachet", w.su[i] ? "vrai" : "faux")}>{w.su[i] ? t.mots.vrai : t.mots.faux}</span>}{w.phase === "denoncer" && on ? <span className="mt-1 block font-bold text-[var(--prune)]">{t.a.denonce}</span> : null}{said(i).map((x) => <span key={x.seat} className="mt-1 block text-sm">{mets(x.dit ? t.a.temoinVrai : t.a.temoinFaux, { a: nom(x.seat) })} <span className="text-encre-2">{mets(t.a.franchise, { a: w.franc[x.seat]!.vrai, b: w.franc[x.seat]!.vrai + w.franc[x.seat]!.faux })}</span></span>)}</button></li>; })}</ul>
    {w.phase === "temoigner" ? <Jetons label={t.a.temoigner} set={set} list={[...[true, false].map((x): Opt => ({ key: String(x), label: x ? t.a.jeDisVrai : t.a.jeDisFaux, on: d.dit === x && !d.silence, choice: { ...(typeof d.at === "number" ? { at: d.at } : {}), dit: x }, ton: x ? "vrai" : "faux" })), { key: "s", label: t.a.silence, note: t.a.silenceNote, on: d.silence === true, choice: { silence: true } }]} /> : null}</>;
}
function Roue({ w, d, set, t, sujet }: P<ecole.RoueView>) {
  const k = d.secteur as number | undefined, c = k === undefined ? null : w.tirage[k]!, e = Number(d.effort), nrj = w.moi!.energie, max = Math.min(3, Math.floor(nrj / (c === "penurie" ? 2 : 1)));
  return <><Fait>{t.a.sujet}{t.colon}<b>{sujet(w.sujet)}</b>. {mets(t.a.energie, { n: nrj })}</Fait>
    <Jetons large label={t.a.contrainte} set={set} list={w.tirage.map((x, i) => ({ key: x, label: `${t.mots[`con-${x}`]} ×${dec(t, w.facteur[i]!)}`, note: mets(t.contraintes[x]!, { a: sujet(w.impose), n: w.sablier }), icone: x, on: k === i, choice: { secteur: i, effort: Math.min(e, Math.floor(nrj / (x === "penurie" ? 2 : 1))) } }))} />
    <Dose id="effort" label={t.a.effort} value={Math.min(e, max)} min={0} max={max} t={t} set={(effort) => set({ ...d, effort })} /><p className="text-sm">{c ? mets(t.a.effortNote, { n: coutEffort(c, e) }) : t.a.effortAide}</p></>;
}
function Encheres({ v, w, d, set, t, sujet }: P<ecole.EncheresView>) {
  const me = w.moi!, offres = (d.offres as number[] | undefined) ?? [0, 0, 0];
  if (w.phase === "epreuve") return <><Fait>{t.a.sujet}{t.colon}<b>{sujet(w.sujet)}</b>.{me.lots.length ? ` ${t.a.tesLots}${t.colon}${me.lots.map((l) => t.mots[`lot-${l}`]!.toLowerCase()).join(", ")}.` : ""}{me.brouille ? ` ${t.a.brouille}` : ""}</Fait>
    <Jetons trois label={t.a.niveau} set={set} list={niveaux(t, d, "niveau", (n) => `${w.points[n - 1]} ${t.end.points}`)} />{w.matieres.length ? <Jetons label={t.a.matiere} set={set} list={w.matieres.map((s, i) => ({ key: String(i), label: sujet(s), on: d.matiere === i, choice: { ...d, matiere: i } }))} /> : null}</>;
  const best = (l: number) => v.seats.filter((s) => s.i !== v.me).map((s) => w.joueurs[s.i]!.offres?.[l] ?? 0).reduce((a, b) => Math.max(a, b), 0);
  return <><Aide>{w.phase === "surenchere" ? t.a.surenchereAide : pl(t, t.a.venteAide, Math.max(0, w.rounds - w.round))}</Aide>
    <Offres offres={offres} budget={me.budget} min={w.phase === "surenchere" ? me.offres ?? undefined : undefined} t={t} set={(o) => set({ offres: o })} noms={w.lots.map((l, i) => ({ titre: t.mots[`lot-${l}`]!, note: `${t.lots[l]}${w.phase === "surenchere" ? ` ${mets(t.a.meilleure, { n: best(i) })}` : ""}` }))} />
    {w.prochains.length ? <p className="text-sm text-encre-2">{t.a.prochains}{t.colon}{w.prochains.map((l) => t.mots[`lot-${l}`]!.toLowerCase()).join(", ")}.</p> : null}</>;
}
function Handicap({ w, d, set, t, sujet }: P<ecole.HandicapView>) {
  const cuts = w.mine === w.coupeur, coupe = (d.coupe as boolean[] | undefined) ?? [], b = w.bareme, dit = (x: ecole.Avantage) => mets(t.avantages[x]!, { n: x === "avance" ? b.avance : x === "dur" ? b.dur : x === "filet" ? b.filet : b.bonusTemps, a: b.temps }), nomA = (x: ecole.Avantage) => t.avantagesNom[x]!;
  if (w.phase === "match") return <><Fait>{t.a.sujet}{t.colon}<b>{sujet(w.sujet)}</b></Fait><ul className="space-y-1 text-sm">{w.miens!.map((x) => <li key={x}><b>{nomA(x)}</b>{t.colon}{dit(x)}</li>)}</ul><Jetons label={t.a.niveau} set={set} list={niveaux(t, d, "niveau", (n) => mets(t.a.points, { n: Math.round(w.points * (n === 2 ? 1.35 : 1)) }), [1, 2]).map((o, i) => ({ ...o, label: i ? t.a.ambitieux : t.a.normal }))} /></>;
  if ((w.phase === "partage") !== cuts) return <Dit titre={t.a.echauffe}>{mets(t.a.echauffeNote, { n: b.elan })}</Dit>;
  if (w.phase === "choix") return <><Aide>{t.a.lotAide}</Aide><Jetons large label={t.a.lot} set={set} list={w.lots!.map((l, i) => ({ key: String(i), label: `${t.a.lot} ${i + 1}${t.colon}${l.map(nomA).join(", ")}`, note: l.map(dit).join(" "), on: d.lot === i, choice: { lot: i } }))} /></>;
  return <><Aide>{t.a.coupeAide}</Aide><ul className="space-y-2">{w.pose.map((x, i) => <li key={x} className="carton flex flex-wrap items-center gap-x-3 gap-y-2"><Art svg={svg(48, 48, embleme(x, G.encre, G.craie, G.prune))} className="w-9 shrink-0" /><span className="min-w-40 flex-1 leading-snug"><b>{nomA(x)}</b><span className="block text-sm">{dit(x)}</span></span><span role="group" aria-label={nomA(x)} className="flex gap-1">{[true, false].map((s) => <button key={String(s)} type="button" aria-pressed={!!coupe[i] === s} onClick={() => set({ coupe: w.pose.map((_, k) => (k === i ? s : !!coupe[k])) })} className="jeton petit">{t.a.lot} {s ? 1 : 2}</button>)}</span></li>)}</ul></>;
}
function Alliances({ v, w, d, set, t, nom, sujet }: P<ecole.AlliancesView>) {
  const me = w.moi!, secret = <Fait><b>{t.a.objectif}{t.colon}{t.objectifs[me.objectif]![0]}</b>. {mets(t.objectifs[me.objectif]![1], { n: me.besoin })} ({me.avance}/{me.besoin})</Fait>, passe = (i: number) => mets(t.a.parole, { a: w.joueurs[i]!.tenues, b: w.joueurs[i]!.trahies });
  if (w.phase === "offre") return <>{secret}<Jetons label={t.a.proposer} set={set} list={[...v.seats.filter((s) => s.i !== v.me).map((s): Opt => ({ key: String(s.i), label: s.short, note: passe(s.i), on: d.a === s.i, choice: { part: d.part ?? 50, garantie: d.garantie ?? 0, a: s.i }, tete: s })), { key: "seul", label: t.a.seul, note: mets(t.a.seulNote, { n: w.seul }), on: d.seul === true, choice: { seul: true } }]} />
    {typeof d.a === "number" ? <><Dose id="part" label={mets(t.a.part, { a: nom(d.a) })} value={Number(d.part)} min={20} max={80} pas={5} unite=" %" t={t} set={(part) => set({ ...d, part })} /><Dose id="garantie" label={t.a.garantie} value={Number(d.garantie)} min={0} max={Math.min(w.garantieMax, w.joueurs[v.me!]!.points)} t={t} set={(garantie) => set({ ...d, garantie })} /><p className="text-sm">{t.a.garantieNote}</p></> : null}</>;
  if (w.phase === "signature") return <>{secret}{me.recues.length ? null : <Aide>{t.a.sansOffre}</Aide>}<Jetons large label={t.a.signer} set={set} list={[...me.recues.map((o): Opt => ({ key: String(o.de), label: nom(o.de), note: `${mets(t.a.offreNote, { a: o.part, n: o.garantie })} ${passe(o.de)}`, on: d.signe === o.de, choice: { signe: o.de }, tete: v.seats[o.de], off: o.garantie > w.joueurs[v.me!]!.points })), { key: "seul", label: t.a.seul, note: mets(t.a.seulNote, { n: w.seul }), on: d.seul === true, choice: { seul: true } }]} /></>;
  if (w.phase === "action") return me.pacte ? <>{secret}<Fait>{mets(t.a.pacte, { a: nom(me.pacte.avec), b: me.pacte.part, n: me.pacte.garantie })} {t.a.sujet}{t.colon}{sujet(w.sujet)}.</Fait><Jetons large label={t.play.list} set={set} list={(["tenir", "trahir"] as const).map((x) => ({ key: x, label: x === "tenir" ? t.a.tenirParole : t.a.trahir, note: x === "tenir" ? t.a.tenirNote : mets(t.a.trahirNote, { n: w.vol }), icone: x, on: d.act === x, choice: { act: x } }))} /></> : <>{secret}<Dit titre={t.a.seul} sous={sujet(w.sujet)}>{mets(t.a.seulNote, { n: w.seul })}</Dit></>;
  return <><Aide>{mets(t.a.partageAide, { n: w.fonds * v.seats.length })}</Aide><Jetons large label={t.a.voter} set={set} list={ecole.PARTAGES.map((p) => ({ key: p, label: t.mots[`partage-${p}`]!, note: t.partages[p], on: d.vote === p, choice: { vote: p } }))} /></>;
}
function Cachee({ v, w, d, set, t, nom, sujet }: P<ecole.CacheeView>) {
  const me = w.moi!, act = d.act as string | undefined, code = (d.code as (number | null)[] | undefined) ?? w.cadrans.map((_, f) => { const l = ecole.possibles(me.indices.filter((x) => x.sur || !w.peutMentir), f); return l.length === 1 ? l[0]! : null; }), cran = (o: number) => t.mots[`cran-${o}`]!, don = d.don as { indice: number; a?: number; faux: boolean } | undefined, keep = don ? { don } : {};
  const line = (x: { f: number; o: number; de: number | null; sur: boolean }) => `${mets(t.a.indice, { a: x.f + 1, b: cran(x.o) })}${x.de === null ? "" : `, ${mets(t.a.deQui, { a: nom(x.de) })}`}${x.sur || (x.de !== null && !w.peutMentir) ? "" : `, ${t.a.aVerifier}`}`;
  return <><Aide>{mets(t.a.cacheeAide, { n: w.gain, a: w.rate })}</Aide>
    <Jetons label={t.a.fouiller} set={set} list={w.cadrans.map((c, f) => ({ key: `f${f}`, label: mets(t.a.cadran, { n: f + 1 }), note: `${sujet(c)}, ${pl(t, t.a.restants, ecole.possibles(me.indices, f).length)}`, on: act === "fouiller" && d.f === f, choice: { ...keep, act: "fouiller", f } }))} />
    {me.indices.some((x) => !x.sur) ? <details open={act === "verifier"}><summary className="lien">{t.a.verifier}</summary><div className="mt-2"><Jetons large label={t.a.verifier} set={set} list={me.indices.flatMap((x, k): Opt[] => (x.sur ? [] : [{ key: String(k), label: line(x), on: act === "verifier" && d.indice === k, choice: { ...keep, act: "verifier", indice: k } }]))} /></div></details> : null}
    <details open={act === "conclure"}><summary className="lien">{t.a.conclure}</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{code.map((x, f) => <label key={f} className="flex items-center justify-between gap-2 font-bold">{mets(t.a.cadran, { n: f + 1 })}<select className="choixliste" value={x ?? ""} onChange={(e) => set({ ...keep, act: "conclure", code: code.map((y, i) => (i === f ? (e.target.value === "" ? null : Number(e.target.value)) : y)) })}><option value="">?</option>{[0, 1, 2, 3].map((o) => <option key={o} value={o}>{cran(o)}</option>)}</select></label>)}</div><button type="button" className="jeton petit mt-2" aria-pressed={act === "conclure"} disabled={!code.every((x) => x !== null)} onClick={() => set({ ...keep, act: "conclure", code })}>{t.a.tenter}</button></details>
    <details><summary className="lien">{mets(t.a.mesIndices, { n: me.indices.length })}</summary><ul className="mt-1 text-sm">{me.indices.map((x, i) => <li key={i}>{line(x)}</li>)}</ul></details>
    {v.seats.length > 1 && me.indices.length ? <details open={!!don}><summary className="lien">{t.a.donner}</summary><div className="mt-2 space-y-2"><p className="text-sm">{pl(t, t.a.donnerNote, w.partage)}</p>
      <select aria-label={t.a.donner} className="choixliste w-full" value={don?.indice ?? ""} onChange={(e) => { const { don: _, ...rest } = d; set(e.target.value === "" ? rest : { ...rest, don: { indice: Number(e.target.value), a: don?.a ?? -1, faux: don?.faux ?? false } }); }}><option value="">{t.a.rienDonner}</option>{me.indices.map((x, i) => <option key={i} value={i}>{line(x)}</option>)}</select>
      {don ? <><select aria-label={t.a.qui} className="choixliste w-full" value={don.a ?? -1} onChange={(e) => set({ ...d, don: { ...don, a: Number(e.target.value) } })}><option value={-1}>{t.a.aTous}</option>{v.seats.filter((s) => s.i !== v.me).map((s) => <option key={s.i} value={s.i}>{s.short}</option>)}</select>{w.peutMentir ? <label className="flex min-h-11 items-center gap-2 font-bold"><input type="checkbox" className="size-5 accent-[var(--prune)]" checked={don.faux} onChange={(e) => set({ ...d, don: { ...don, faux: e.target.checked } })} />{t.a.fauxIndice}</label> : null}</> : null}</div></details> : null}</>;
}
function Double({ w, d, set, t, sujet }: P<ecole.DoubleView>) {
  const me = w.moi!, left = w.rounds - w.round + 1;
  return <><Fait>{mets(t.a.doubleFait, { a: me.table, b: me.coffre })}</Fait>
    <Jetons large label={t.play.list} set={set} list={ecole.DOUBLE_GESTES.map((g) => ({ key: g, label: t.a.double[g]!, note: mets(t.a.doubleNote[g]!, { n: g === "arreter" ? w.calme * left : g === "moitie" ? Math.ceil(me.table / 2) : me.table }), on: d.geste === g, off: g === "moitie" && me.table < 2, choice: g === "arreter" ? { geste: g } : { ...d, geste: g } }))} />
    {d.geste && d.geste !== "arreter" ? <Jetons label={t.a.niveau} set={set} list={w.epreuves.map((e, i) => ({ key: String(i), label: `${t.a.niveaux[i]}, +${e.gain}`, note: `${sujet(e)}, ×${dec(t, e.mult)}`, on: d.niveau === i + 1, choice: { ...d, niveau: i + 1 } }))} /> : null}
    {me.filet && d.geste && d.geste !== "arreter" && d.geste !== "garder" ? <label className="flex min-h-11 items-center gap-2 font-bold"><input type="checkbox" className="size-5 accent-[var(--prune)]" checked={d.filet === true} onChange={(e) => { const { filet: _, ...rest } = d; set(e.target.checked ? { ...rest, filet: true } : rest); }} />{t.a.filet}</label> : null}</>;
}
/** Un duel à deux, le même dans Le Défi du Conseil et La Reine du jeu. */
function Duel({ x, d, set, t, face, sujet }: { x: ecole.DuelVue; d: Record<string, unknown>; set: (d: Draft) => void; t: EcoleTextes; face: string; sujet: (s: ecole.Sujet) => string }) {
  const mise = <Dose id="mise" label={t.a.duelMise} value={Number(d.mise)} min={1} max={3} t={t} set={(n) => set({ ...d, mise: n })} />, aide = <Aide>{mets(t.duels[x.jeu]![x.temps - 1]!, { a: face })}</Aide>;
  switch (x.jeu) {
    case "voile": return x.temps === 1 ? <>{x.carte ? <Enonce e={x.carte} su={x.vrai ?? undefined} t={t} /> : null}{aide}<Jetons label={t.a.annonce} set={set} list={[true, false].map((b) => ({ key: String(b), label: b ? t.a.annonceVraie : t.a.annonceFausse, note: b === x.vrai ? t.a.franc : t.a.bluff, on: d.dit === b, choice: { ...d, dit: b }, ton: b ? "vrai" : "faux" }))} />{mise}</>
      : <>{x.saCarte ? <Enonce e={x.saCarte} t={t}><p className="mt-1 font-bold">{mets(t.a.ilAnnonce, { a: face, b: x.saDit ? t.mots.vrai! : t.mots.faux!, n: x.saMise })}</p></Enonce> : null}{aide}<Jetons label={t.a.verdict} set={set} list={[false, true].map((b) => ({ key: String(b), label: b ? t.a.accuse : t.a.crois, on: d.accuse === b, choice: { ...d, accuse: b }, ton: b ? "faux" : "vrai" }))} />{mise}</>;
    case "compas": return <>{aide}<Offres pas={2} offres={(d.offres as number[] | undefined) ?? [0, 0, 0]} budget={x.budget} t={t} set={(offres) => set({ offres })} noms={x.lots.map((n, i) => ({ titre: mets(t.a.lotDe, { n: i + 1 }), note: mets(t.a.points, { n }) }))} /><p className="text-sm">{mets(t.a.sonBudget, { a: face, n: x.sonBudget })}</p></>;
    case "balance": return x.temps === 1 ? <>{aide}<Dose id="part" label={t.a.maPart} value={Number(d.part)} min={20} max={80} pas={5} unite=" %" t={t} set={(part) => set({ part })} /><p className="text-sm">{sujet(x.sujet)}</p></> : <>{aide}<Fait>{mets(t.a.offreRecue, { a: face, n: x.offre!.part, b: Math.round((x.pot * x.offre!.part) / 100) })}</Fait><Jetons label={t.a.verdict} set={set} list={[true, false].map((b) => ({ key: String(b), label: b ? t.a.accepter : t.a.refuser, on: d.accepte === b, choice: { accepte: b }, ton: b ? "vrai" : "faux" }))} /></>;
    case "loupe": return <>{aide}<ul className="grid gap-2 sm:grid-cols-2">{x.table.map((e, i) => <li key={i}><button type="button" aria-pressed={d.at === i} onClick={() => set({ ...d, at: i })} className={cn("carton touche h-full w-full text-left", d.at === i && (x.temps === 2 ? "barre" : "choisi"))}><span className="block text-sm text-encre-2"><MathText>{e.ask}</MathText></span><span className="block leading-snug"><b><MathText>{e.left}</MathText></b>{t.colon}<b className="text-[var(--prune)]"><MathText>{e.dit}</MathText></b></span>{x.su[i] === undefined ? null : <span className={cn("cachet", x.su[i] ? "vrai" : "faux")}>{x.su[i] ? t.mots.vrai : t.mots.faux}</span>}</button></li>)}</ul>{x.temps === 2 ? mise : null}</>;
    case "couronne": return <>{aide}<Jetons label={t.a.posture} set={set} list={ecole.POSTURES.map((k, i) => ({ key: k, label: t.mots[`pos-${k}`]!, note: t.postures[k], icone: k, on: d.posture === i, choice: { ...d, posture: i } }))} />{mise}{x.siennes.length ? <p className="text-sm">{mets(t.a.habitudes, { a: face })}{t.colon}{x.siennes.map((k) => t.mots[`pos-${ecole.POSTURES[k]}`]!.toLowerCase()).join(", ")}.</p> : null}</>;
  }
}
function Defi({ w, d, set, t, nom, sujet }: P<ecole.DefiView>) {
  if (w.phase !== "choix") { const x = w.moi!.duel; return x ? <Duel x={x} d={d} set={set} t={t} sujet={sujet} face={w.moi!.face !== null ? nom(w.moi!.face) : t.mots[`membre-${x.jeu}`]!} /> : null; }
  return <><Aide>{mets(t.a.defiMembres, { n: w.requis })}</Aide><Jetons large label={t.a.membre} set={set} list={w.membres.map((m, i) => ({ key: m.jeu, label: t.mots[`membre-${m.jeu}`]!, note: t.membres[m.jeu], icone: m.jeu, on: d.membre === i, off: !w.ouverts.includes(i), choice: { membre: i } }))} /></>;
}
function Reine({ v, w, d, set, t, nom, sujet }: P<ecole.ReineView>) {
  const me = w.moi!, tete = <Fait><b>{t.mots[`etape-${w.phase}`]}</b>{t.colon}{t.etapes[w.phase]}</Fait>;
  if (me.duel) return <>{tete}<Duel x={me.duel} d={d} set={set} t={t} sujet={sujet} face={me.face !== null ? nom(me.face) : ""} /></>;
  if (me.honneur) return <>{tete}<Aide>{t.a.honneur}</Aide><Jetons trois label={t.a.niveau} set={set} list={niveaux(t, d, "honneur", (n) => mets(t.a.points, { n: Math.round(w.honneur * (1 + 0.5 * (n - 1))) }))} /></>;
  switch (w.phase) {
    case "qualification": return <>{tete}<Dose id="mise" label={t.a.engage} value={Number(d.mise)} min={2} max={w.miseMax} t={t} set={(mise) => set({ mise })} /><p className="text-sm">{sujet(w.sujet)}</p></>;
    case "individuelle": case "savoir": return <>{tete}<p className="text-sm">{sujet(w.sujet)}</p><Jetons trois label={t.a.niveau} set={set} list={niveaux(t, d, "niveau", (n) => mets(t.a.points, { n: Math.round((w.phase === "savoir" ? w.savoir : 10) * [1, 1.6, 2.2][n - 1]!) }))} /></>;
    case "cachee": return <>{tete}<ul className="space-y-2">{w.table.map((e, i) => <li key={i}><button type="button" aria-pressed={d.at === i} onClick={() => set({ ...d, at: i })} className={cn("carton touche w-full text-left", d.at === i && "barre")}><span className="block text-sm text-encre-2"><MathText>{e.ask}</MathText></span><span className="block text-lg leading-snug"><b><MathText>{e.left}</MathText></b>{t.colon}<b className="text-[var(--prune)]"><MathText>{e.dit}</MathText></b></span>{me.certif?.at === i ? <span className={cn("cachet", me.certif.vrai ? "vrai" : "faux")}>{me.certif.vrai ? t.mots.vrai : t.mots.faux}</span> : null}</button></li>)}</ul><Dose id="mise" label={t.a.duelMise} value={Number(d.mise)} min={1} max={3} t={t} set={(mise) => set({ ...d, mise })} /></>;
    case "encheres": return <>{tete}<Offres pas={2} offres={(d.offres as number[] | undefined) ?? [0, 0, 0]} budget={w.budget} t={t} set={(offres) => set({ offres })} noms={ecole.PRIX.map((p) => ({ titre: t.mots[`prix-${p}`]!, note: t.prix[p]! }))} /></>;
    default: return <>{tete}<Fait>{me.face === null ? t.a.sansVoisin : mets(t.a.allieJour, { a: nom(me.face), b: w.joueurs[me.face]!.tenues, c: w.joueurs[me.face]!.trahies })} {sujet(w.sujet)}.</Fait><Jetons large label={t.play.list} set={set} list={(["tenir", "trahir"] as const).map((x) => ({ key: x, label: x === "tenir" ? t.a.tenirParole : t.a.trahir, note: t.a[x === "tenir" ? "reineTenir" : "reineTrahir"], icone: x, on: d.act === x, choice: { act: x } }))} /></>;
  }
}

const PANNEAUX: Record<string, (p: P<never>) => ReactNode> = {
  "la-table-des-engagements": Table, "le-bluff": Bluff, "la-main-secrete": Main, "le-systeme-des-dettes": Dettes, "le-conseil-des-eleves": Conseil, "la-revolution": Revolution, "le-jeu-des-mensonges": Mensonges, "la-roue-des-contraintes": Roue,
  "les-encheres": Encheres, "le-match-a-handicap": Handicap, "la-bataille-des-alliances": Alliances, "le-jeu-a-information-cachee": Cachee, "double-ou-rien": Double, "le-defi-du-conseil": Defi, "la-reine-du-jeu": Reine,
};
/** Le panneau de choix : tout ce que la scène montre et permet, en mots, au doigt comme au clavier. */
export function Choices({ v, d, set }: { v: MatchView; d: Draft; set: (d: Draft) => void }) {
  const t = useE(), lang = useLocale(), Panneau = PANNEAUX[v.mode] as ((p: P<unknown>) => ReactNode) | undefined;
  const mat = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang), sujet = (s: { topic: string; subject: string }) => insecables([mat(s.subject), s.topic].filter(Boolean).join(", "));
  return Panneau ? <Panneau v={v} w={v.world} d={d ?? {}} set={set} t={t} nom={(i) => (i === v.me ? t.play.you : v.seats[i]?.short ?? "")} mat={mat} sujet={sujet} /> : null;
}
