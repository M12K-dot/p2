import type { ReactNode } from "react";
import { cites as C } from "@p2/pedagogy/client";
import { CARTE_H, CARTE_W, carteMonde, place } from "@p2/game/src/cites-libres/carte-monde";
import { BIEN, EVENEMENT, GENRE, JAUGE, METIER, SAISON, type Nom } from "@p2/game/src/cites-libres/icones";
import type { CitesT } from "@/i18n/cites";
import { cn } from "@/lib/cn";
import type { VueMonde } from "@/server/univers/cites/monde";
import { Blason, Signe } from "./art";
import { Carte, type FicheIle } from "./carte";

/** Les morceaux de la page du monde, communs à l'élève, à l'enseignant et à l'administration. Aucun ne décide. */
export type Nu = Omit<VueMonde, "moi">;
export const jourDe = (iso: string, locale: "fr" | "en") => new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Douala" }).format(new Date(iso));
export const nomDe = (m: Nu, p: CitesT, g: number | undefined) => (g === undefined || !m.guildes[g] ? "?" : p.mots.guilde(m.guildes[g]!.ens));
/** La phrase d'un fait du journal. Un fait inconnu se tait. */
export function phrase(f: C.Fait, m: Nu, p: CitesT): string | null {
  const j = p.journal, g = nomDe(m, p, f.g), o = nomDe(m, p, f.o), i = (f.i ?? 0) + 1, n = f.n ?? 0, M = p.mots;
  switch (f.k) {
    case "naissance": case "mission": case "mission-suite": case "menace": case "menace-chassee": case "menace-partie": return j[f.k];
    case "guerriers": case "prospere": case "fondation": case "enseigne": return j[f.k](g); case "figure": return j.figure(g, M.figures[n]!); case "loi": return j.loi(g, M.lois[n]!); case "ile": return j.ile(g, i);
    case "ile-passee": case "bataille-gagnee": case "bataille-tenue": return j[f.k](g, i, o); case "defi": return j.defi(g, i, o, n); case "pacte": case "offre": return j[f.k](g, o, M.genres[n]!.toLowerCase()); case "pacte-tenu": case "pacte-rompu": case "preavis": return j[f.k](g, o);
    case "brume": case "maree": return j[f.k](i); case "loi-tombee": case "gene": return j[f.k](p.monde.genes[n]![0].toLowerCase()); case "evenement": return j.evenement(M.evenements[n]!.toLowerCase()); case "saison": return j.saison(M.saisons[n]!); case "trace": return j.trace(g, i, p.monde.tracesMots[n]!); default: return null;
  }
}
/** Ce que la page dit de chaque île. */
export function fiches(m: Nu, p: CitesT, touche: readonly number[] = []): FicheIle[] {
  const t = p.monde; return m.iles.map((x, i) => { const tr = x.trace.flatMap((n, k) => (n ? [`${t.tracesMots[k]} ${n}`] : [])), w = x.poids.map((n, g) => ({ n, g })).filter((q) => q.n > 0).sort((a, b) => b.n - a.n).slice(0, 2); return { ou: place(i), titre: t.ile(i + 1), jouer: touche.includes(i) && !x.dort, lignes: [x.capitale !== null ? t.capitale(nomDe(m, p, x.capitale)) : x.a < 0 ? t.libre : t.tenue(nomDe(m, p, x.a)), ...(x.dort ? [t.dort] : []), ...(x.brume ? [t.brume(x.brume)] : []), ...(tr.length ? [t.traces(tr.join(", "))] : []), ...w.map((q) => t.poids(nomDe(m, p, q.g), Math.round(q.n)))] }; });
}
const Titre = ({ id, children }: { id?: string; children: ReactNode }) => <h2 id={id} className="scroll-mt-4 text-2xl sm:text-3xl">{children}</h2>;
const Ligne = ({ n, c, children }: { n: Nom; c?: string; children: ReactNode }) => <li className="flex items-start gap-3 leading-snug"><Signe n={n} c={c} className="w-7" /><span className="min-w-0 flex-1 pt-0.5">{children}</span></li>;

export function CarteDuMonde({ m, p, mine = null, touche = [] }: { m: Nu; p: CitesT; mine?: number | null; touche?: readonly number[] }) {
  return <Carte svg={carteMonde({ ...m, guildes: m.guildes.map((g) => ({ ens: g.ens, pierres: g.pierres })) }, mine)} forme={`${CARTE_W} / ${CARTE_H}`} iles={fiches(m, p, touche)} />;
}
/** Ce que le monde prépare : la saison, l'événement, la mission, le Grondeur, la gêne. */
export function Commun({ m, p }: { m: Nu; p: CitesT }) {
  const t = p.monde; return <section aria-labelledby="commun"><Titre id="commun">{t.commun}</Titre><ul className="mt-4 space-y-3.5">
    <Ligne n={SAISON[m.saison]!} c="#3b82b8">{t.saison(p.mots.saisons[m.saison]!, m.rang + 1, m.duree)}</Ligne>
    <Ligne n={EVENEMENT[m.evenement]!} c="#d8502f"><b>{t.evenement(p.mots.evenements[m.evenement]!.toLowerCase())}</b><span className="block text-sm">{t.evenements[m.evenement]}</span></Ligne>
    <Ligne n="boussole" c="#1f7a63"><b>{t.mission(m.mission.fait, m.mission.but)}</b><span className="jauge jade mt-1.5"><i style={{ width: `${Math.min(100, (m.mission.fait / m.mission.but) * 100)}%` }} /></span><span className="mt-1 block text-sm">{t.missionAide}</span></Ligne>
    <Ligne n={m.menace ? "brume" : "soleil"} c={m.menace ? "#6f5aa0" : "#cf8a1a"}>{m.menace ? <><b>{t.menace(Math.round((m.menace.vie / m.menace.max) * 100))}</b><span className="block text-sm">{t.menaceChemin(m.menace.chemin.map((i) => t.ile(i + 1).toLowerCase()).join(", "))}</span></> : t.calme}</Ligne>
    <Ligne n={m.gene === null ? "coche" : "clos"} c={m.gene === null ? "#1f7a63" : "#8f3a5a"}>{m.gene === null ? t.sansGene : <><b>{t.gene(t.genes[m.gene]![0].toLowerCase())}</b><span className="block text-sm">{t.genes[m.gene]![1]} {t.signatures(m.signatures, m.petition)}.</span></>}</Ligne>
  </ul></section>;
}
export function Cites({ m, p, mine = null, lien }: { m: Nu; p: CitesT; mine?: number | null; lien?: (g: number) => string }) {
  const t = p.monde; return <section aria-labelledby="cites"><Titre id="cites">{t.cites}</Titre><ul className="mt-4 grid gap-x-5 gap-y-5 pr-2 sm:grid-cols-2 lg:grid-cols-3">{m.guildes.map((g, k) => ({ g, k })).sort((a, b) => a.g.rang - b.g.rang || a.k - b.k).map(({ g, k }) => <li key={k} className={cn("bloc flex gap-3 px-4 py-3", k === mine ? "peche" : "clair")}><Blason e={g.ens} className="w-12" /><div className="min-w-0 flex-1"><p className="titre text-lg">{p.mots.guilde(g.ens)}</p><p className="text-sm leading-snug">{t.eclat(g.eclat)}, {t.membres(g.membres, m.places)}{k === mine ? `, ${t.tienne}` : ""}</p>{g.loi === null ? null : <p className="text-sm leading-snug">{t.loi(p.mots.lois[g.loi]!.toLowerCase())}</p>}{lien ? <a href={lien(k)} className="lien text-sm">{t.voir}</a> : null}</div></li>)}</ul></section>;
}
export function Dates({ m, p, locale }: { m: Nu; p: CitesT; locale: "fr" | "en" }) {
  const t = p.monde, mots = (x: Nu["calendrier"][number]) => (x.k === "bataille" ? `${t.ile((x.i ?? 0) + 1)}${p.colon}${nomDe(m, p, x.g)}, ${nomDe(m, p, x.o)}` : x.k === "menace" ? p.mots.grondeur : x.k === "saison" ? p.mots.saisons[x.n ?? 0]! : `${p.mots.genres[x.n ?? 0]}${p.colon}${nomDe(m, p, x.g)}, ${nomDe(m, p, x.o)}`), signe = (x: Nu["calendrier"][number]): Nom => (x.k === "bataille" ? "bouclier" : x.k === "menace" ? "brume" : x.k === "saison" ? SAISON[x.n ?? 0]! : GENRE[x.n ?? 0]!);
  return <section aria-labelledby="dates"><Titre id="dates">{t.calendrier}</Titre><ul className="mt-4 space-y-3">{m.calendrier.slice(0, 10).map((x, i) => <Ligne key={i} n={signe(x)}>{mots(x)}<span className="block text-sm">{t.dans(x.dans)}, {jourDe(x.date, locale)}</span></Ligne>)}</ul></section>;
}
export function Batailles({ m, p }: { m: Nu; p: CitesT }) {
  const t = p.monde; return <section aria-labelledby="bat"><Titre id="bat">{t.batailles}</Titre>{m.batailles.length ? <ul className="mt-4 space-y-3">{m.batailles.map((b, i) => <Ligne key={i} n="bouclier" c="#d8502f">{t.bataille(b.ile + 1, nomDe(m, p, b.a), nomDe(m, p, b.b), b.semaine)}<span className="block text-sm">{t.efforts(b.efforts[0], b.efforts[1])}</span></Ligne>)}</ul> : <p className="mt-2">{t.aucuneBataille}</p>}
    <h3 className="mt-6 text-xl">{t.pactes}</h3>{m.pactes.length ? <ul className="mt-3 space-y-3">{m.pactes.map((q, i) => <Ligne key={i} n={q.rompu === null ? GENRE[q.genre]! : "rompre"} c={q.rompu === null ? "#b3741a" : "#8f3a5a"}>{t.pacte(nomDe(m, p, q.a), nomDe(m, p, q.b), p.mots.genres[q.genre]!.toLowerCase(), q.fin)}</Ligne>)}</ul> : <p className="mt-2">{t.aucunPacte}</p>}</section>;
}
export function Journal({ m, p }: { m: Nu; p: CitesT }) {
  const t = p.monde, rows = m.journal.flatMap((f, i) => { const x = phrase(f, m, p); return x ? [{ s: f.s, x, i }] : []; }), weeks = [...new Set(rows.map((r) => r.s))], part = (list: number[]) => list.map((w) => <li key={w}><p className="titre text-lg">{t.sem(w)}</p><ul className="mt-1 space-y-1 border-l-4 border-[var(--corail)] pl-3 leading-snug">{rows.filter((r) => r.s === w).map((r) => <li key={r.i}>{r.x}</li>)}</ul></li>);
  return <section aria-labelledby="journal"><Titre id="journal">{t.journal}</Titre>{rows.length ? <><ol className="mt-4 space-y-5">{part(weeks.slice(0, 3))}</ol>{weeks.length > 3 ? <details className="mt-3"><summary className="lien cursor-pointer">{t.plus}</summary><ol className="mt-2 space-y-5">{part(weeks.slice(3))}</ol></details> : null}</> : <p className="mt-2">{t.journalVide}</p>}</section>;
}
/** Réserves et bâtiments d'une cité. */
export function Cite({ m, p, g }: { m: Nu; p: CitesT; g: number }) {
  const t = p.monde, q = m.guildes[g]!; return <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2"><div><h3 className="text-xl">{t.jauges}</h3><ul className="mt-3 space-y-3">{q.jauges.map((n, j) => <Ligne key={j} n={JAUGE[j]!} c={["#d9822b", "#4f62b0", "#b8861c", "#c4567c"][j]}><span className="flex justify-between gap-3"><span>{p.mots.jauges[j]}</span><b className="tabular-nums">{n}</b></span><span className="jauge mt-1"><i style={{ width: `${(n / C.RESERVE_MAX) * 100}%` }} /></span></Ligne>)}</ul></div>
    <div><h3 className="text-xl">{t.batiments}</h3><ul className="mt-3 space-y-1.5 leading-snug">{q.pierres.map((n, b) => ({ n, b })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => <li key={x.b} className="flex justify-between gap-3 border-b border-[var(--color-trait)] pb-1"><span>{p.mots.batiments[x.b]}</span><span className="text-encre-2">{t.etage(C.etageDe(x.n))}</span></li>)}</ul><p className="mt-3 text-sm leading-snug">{q.loi === null ? t.sansLoi : `${t.loi(p.mots.lois[q.loi]!.toLowerCase())}. `}{q.figure === null ? "" : `${t.figure(p.mots.figures[q.figure]!)}.`}</p></div></div>;
}
export const BIENS_C = ["#b06a35", "#7f7a96", "#c98a1c", "#4f7fc0"] as const;
export { BIEN, METIER };
