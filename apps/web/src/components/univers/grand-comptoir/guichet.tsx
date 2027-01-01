"use client";
import { comptoir } from "@p2/pedagogy/client";
import { useG } from "@/i18n/comptoir-client";
import type { MatchView } from "@/server/univers/service";
import { Cachet, Effigie } from "./art";
import type { Choix } from "./choix";
import { Aide, Bilan, Coupons, Question, Reglette } from "./coupons";
import { GuichetSuite } from "./guichet-suite";
import { nombre } from "./recit";
import type { BanqueView, CapitalView, DetteView, MarcheView, RisqueView, TravailView, VenteView } from "./vues";

export type GuichetProps = { v: MatchView; c: Choix; set: (c: Choix) => void };
const pose = (c: Choix, k: string): unknown => (c ? c[k] : undefined);

/** Ce qu'on décide à cette manche, mode par mode. Tout ce que la scène laisse toucher se fait aussi ici, au clavier et à la voix. */
export function Guichet(p: GuichetProps) {
  switch (p.v.mode) {
    case "le-capital-initial": return <Capital {...p} />;
    case "la-vente-aux-encheres": return <Vente {...p} />;
    case "la-dette": return <Dette {...p} />;
    case "l-investissement-risque": return <Risque {...p} />;
    case "le-marche-fluctuant": return <Marche {...p} />;
    case "le-travail-force": return <Travail {...p} />;
    case "la-banque": return <Banque {...p} />;
    default: return <GuichetSuite {...p} />;
  }
}

function Capital({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as CapitalView, etal = pose(c, "etal") as number | undefined, place = (pose(c, "place") as number | undefined) ?? 10, x = etal === undefined ? null : w.etals[etal]!;
  return (
    <div className="space-y-4">
      <Question>{t.etal}</Question>
      <Coupons nom={t.etal} set={set} liste={w.etals.map((e, i) => ({ cle: `${i}`, titre: v.subjects[e.subject] ?? e.subject, note: `${e.topic}, ${t.etage(e.niveau)}${e.vogue ? `. ${t.vogue}` : ""}`, droite: `+${e.taux} %`, on: etal === i, choix: { etal: i, place } }))} />
      <div><p className="mb-1.5 font-bold">{t.somme}</p><Reglette nom={t.somme} val={place} set={(n) => set({ etal, place: Number(n) })} valeurs={comptoir.PLACES.map((n) => ({ v: n, t: n, off: n > w.bourse && n > 10 }))} /></div>
      {x ? <Bilan>{t.rapport(Math.max(1, Math.round((place * x.taux) / 100)))}</Bilan> : null}
    </div>
  );
}

function Vente({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as VenteView, nom = v.subjects[w.lot.subject] ?? w.lot.subject, mise = Math.min(w.bourse, Number(pose(c, "mise") ?? 0)), a = (n: number) => set({ mise: Math.max(0, Math.min(w.bourse, n)) });
  const lot = <div className="flex items-center gap-4"><Cachet de={w.lot.de} a={w.lot.a} dur={w.lot.dur} className="w-16 shrink-0" /><p className="leading-snug"><b>{nom}</b><span className="block">{w.lot.topic}</span><span className="mt-0.5 block text-[0.9rem]">{w.lot.dur ? t.question(g.dur[w.lot.dur]!) : v.variant === "sans-cachet" ? t.muet : t.cachet(g.dur[w.lot.de]!, g.dur[w.lot.a]!)}</span></p></div>;
  if (w.phase === "enchere") return (
    <div className="space-y-4">
      <Question>{t.mise}</Question>{lot}
      <Aide>{t.vaut(w.valeurs[0], w.valeurs[1], w.valeurs[2])} {t.lots(w.lots)}</Aide>
      <div className="flex items-center gap-3"><button type="button" aria-label={t.moins} className="tampon creux petit !px-4" disabled={mise <= 0} onClick={() => a(mise - 5)}>−</button><input type="range" min={0} max={w.bourse} step={1} value={mise} aria-label={t.mise} onChange={(e) => a(Number(e.target.value))} className="h-11 min-w-0 flex-1 accent-[#c92a14]" /><button type="button" aria-label={t.plus} className="tampon creux petit !px-4" disabled={mise >= w.bourse} onClick={() => a(mise + 5)}>+</button></div>
      <p className="flex items-baseline justify-between"><span className="chiffre text-4xl" data-mise>{mise || t.rien}</span><span className="text-[0.95rem]">{t.bourse(w.bourse)}</span></p>
    </div>
  );
  if (w.gagne) return (
    <div className="space-y-4">
      <Question>{t.ouvre}</Question>{lot}<Aide>{t.vautN(w.valeurs[(w.lot.dur ?? 1) - 1]!)}</Aide>
      {w.bourse >= w.porteur && w.porteur > 0 && w.lot.dur !== 1 ? <label className="case"><input type="checkbox" checked={!!pose(c, "porteur")} onChange={(e) => set({ ouvre: true, porteur: e.target.checked })} /><span className="trou" aria-hidden /><span><b>{t.porteur}</b><span className="block text-sm">{t.porteurAide(w.porteur)}</span></span></label> : null}
    </div>
  );
  return <div className="space-y-4"><Question>{t.petites}</Question><Aide>{t.petitesAide(w.petite)}</Aide><Coupons nom={t.petites} set={set} liste={w.petites.map((x, i) => ({ cle: `${i}`, titre: v.subjects[x.subject] ?? x.subject, note: x.topic, on: pose(c, "petite") === i, choix: { petite: i } }))} /></div>;
}

function Dette({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as DetteView, [av, re] = [w.sujets[0]!, w.sujets[1]!], sous = (s: { subject: string; topic: string }) => `${v.subjects[s.subject] ?? s.subject}, ${s.topic}`;
  return (
    <div className="space-y-4">
      {w.ou < w.travees ? <><Question>{t.avance}</Question><Aide>{sous(av)}{w.vent ? `. ${t.ventLeve}` : "."}</Aide>
        {w.permis > 0 ? <Coupons nom={t.avance} set={set} liste={[1, 2, 3].filter((n) => w.ou + n <= w.travees).map((n) => ({ cle: `p${n}`, titre: t.planches(n), note: t.question(g.dur[Math.min(3, v.difficulty + n - 1)]!), droite: t.credit(w.prix[n - 1]!), on: pose(c, "pas") === n, choix: { pas: n }, off: n > w.permis }))} /> : <Bilan>{t.charge}</Bilan>}</> : null}
      {w.dette > 0 ? <Coupons nom={t.rendre} set={set} liste={[{ cle: "r", titre: t.rendre, note: `${sous(re)}. ${t.rendreAide(Math.min(w.rembourse, w.dette))}`, droite: `−${Math.min(w.rembourse, w.dette)}`, on: !!pose(c, "rembourse"), choix: { rembourse: true } }]} /> : null}
      <Aide>{t.poids(w.poids)}</Aide>
    </div>
  );
}

function Risque({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as RisqueView, dit = [t.barge(w.barge), t.voilier(w.tresor), t.navire(w.navire, w.equipage)], maj = (x: string) => `${x[0]!.toUpperCase()}${x.slice(1)}`, h = w.journal.at(-1);
  return (
    <div className="space-y-4">
      <Question>{t.bateau}</Question>
      <Coupons nom={t.bateau} set={set} liste={w.bateaux.map((x, i) => ({ cle: `${i}`, titre: maj(t.bateaux[i]!), note: `${dit[i]} ${v.subjects[x.subject] ?? x.subject}, ${x.topic}.`, droite: <span className="text-sm">{t.coute(w.mises[i]!)}</span>, on: pose(c, "bateau") === i, choix: { bateau: i } }))} />
      {h ? <Aide><b>{t.hier}</b>{g.colon}{h.choix.map((n, i) => `${t.bateaux[i]} ${h.justes[i]}/${n}`).join(", ")}.</Aide> : null}
    </div>
  );
}

function Marche({ v, c, set }: GuichetProps) {
  const t = useG().c, w = v.world as MarcheView, k = pose(c, "t") as number | undefined, garde = !!pose(c, "garde"), x = k === undefined ? null : w.etals[k]!, plein = !!x && x.stock >= w.depot, fin = w.round >= w.rounds;
  return (
    <div className="space-y-4">
      <Question>{t.marche}</Question>
      <Coupons nom={t.marche} set={set} liste={w.etals.map((e, i) => ({ cle: `${i}`, titre: v.subjects[e.subject] ?? e.subject, note: `${e.topic}${e.stock ? `. ${t.stock(e.stock)}` : ""}${w.caravane === i ? `. ${t.caravane}` : ""}${w.suivante === i ? `. ${t.caravaneDemain}` : ""}`, droite: e.prix, on: k === i, choix: { t: i, garde: garde && e.stock < w.depot && !fin } }))} />
      {x ? <><Reglette nom={t.vendre} val={garde ? 1 : 0} set={(n) => set({ t: k, garde: n === 1 })} valeurs={[{ v: 0, t: t.vendre }, { v: 1, t: t.garder, off: plein || fin }]} /><Bilan>{garde ? t.garderAide : t.vendreAide(t.caisses(1 + x.stock), nombre(x.prix * (1 + x.stock)))}</Bilan>{fin ? <Aide>{t.fin}</Aide> : plein ? <Aide>{t.plein}</Aide> : null}</> : null}
    </div>
  );
}

function Travail({ v, c, set }: GuichetProps) {
  const t = useG().c, w = v.world as TravailView, k = pose(c, "tache") as number | undefined, pour = w.dehors ? "corde" : (pose(c, "pour") as string | undefined) ?? "ardoise";
  return (
    <div className="space-y-4">
      <Question>{t.tache}</Question>{w.dehors ? <Bilan>{t.corde(w.corde)}</Bilan> : null}
      <Coupons nom={t.tache} set={set} liste={w.taches.map((x, i) => ({ cle: x.quoi, titre: t.taches[i]!, note: `${v.subjects[x.subject] ?? x.subject}, ${x.topic}`, droite: `+${w.dehors ? w.corde : x.paie}`, on: k === i, choix: { tache: i, pour } }))} />
      {w.dehors ? null : <div><p className="mb-1.5 font-bold">{t.pour}</p><Reglette nom={t.pour} val={pour} set={(x) => set({ tache: k, pour: x })} valeurs={[{ v: "ardoise", t: t.ardoise }, { v: "outil", t: t.outil, off: w.outils >= w.outilsMax }]} /><p className="mt-1.5 text-[0.9rem] leading-snug">{pour === "outil" ? t.outilAide(w.outils, w.outilsMax) : t.ardoiseAide}</p></div>}
    </div>
  );
}

function Banque({ v, c, set }: GuichetProps) {
  const t = useG().c, w = v.world as BanqueView, sujets = (cle: "prepare" | "compte") => <Coupons nom={t.preparer} set={set} liste={w.sujets.map((x, i) => ({ cle: `${i}`, titre: v.subjects[x.subject] ?? x.subject, note: x.topic, on: pose(c, cle) === i, choix: { [cle]: i } }))} />;
  if (w.phase === "guichet" && w.banquier) {
    const taux = Number(pose(c, "taux") ?? 1), plafond = Number(pose(c, "plafond") ?? 2);
    return <div className="space-y-4"><Question>{t.guichet}</Question><div><p className="mb-1.5 font-bold">{t.taux}</p><Reglette nom={t.taux} val={taux} set={(n) => set({ taux: Number(n), plafond })} valeurs={comptoir.TAUX.map((x, i) => ({ v: i, t: `${x} %`, off: v.variant === "un-seul-taux" && i !== 1 }))} /></div><div><p className="mb-1.5 font-bold">{t.plafond}</p><Reglette nom={t.plafond} val={plafond} set={(n) => set({ taux, plafond: Number(n) })} valeurs={comptoir.SOMMES.map((x, i) => ({ v: i, t: x }))} /></div><Aide>{t.guichetAide}</Aide></div>;
  }
  if (w.phase === "guichet") return <div className="space-y-4"><Question>{t.preparer}</Question><Aide>{t.preparerAide(w.bonus)}</Aide>{sujets("prepare")}</div>;
  if (w.banquier) return <div className="space-y-4"><Question>{t.comptes}</Question><Aide>{t.comptesAide}</Aide>{sujets("compte")}</div>;
  const choisi = c && "banque" in c ? (c.banque as number | null) : undefined, somme = Number(pose(c, "somme") ?? 1), o = w.offres.find((x) => x.seat === choisi), k = o ? Math.min(somme, o.plafond) : 0, s = comptoir.SOMMES[k as 0 | 1 | 2], interet = o ? Math.round((s * o.taux) / 100) : 0, gain = Math.round(((s + w.poche) * (w.rendement + (w.prepare ? w.bonus : 0))) / 100);
  return (
    <div className="space-y-4">
      <Question>{t.quelle}</Question>
      <Coupons nom={t.quelle} set={set} liste={[...w.offres.map((x) => ({ cle: `${x.seat}`, titre: t.banque(v.seats[x.seat]?.short ?? ""), note: t.conditions(x.taux, comptoir.SOMMES[x.plafond as 0 | 1 | 2]), on: choisi === x.seat, choix: { banque: x.seat, somme: Math.min(somme, x.plafond) }, marque: <Effigie look={v.seats[x.seat]!.look} className="w-10 shrink-0" /> })), { cle: "sans", titre: t.sans, note: t.sansAide(w.seul), on: choisi === null, choix: { banque: null, somme: 0 } }]} />
      {o ? <><div><p className="mb-1.5 font-bold">{t.combien}</p><Reglette nom={t.combien} val={k} set={(n) => set({ banque: o.seat, somme: Number(n) })} valeurs={comptoir.SOMMES.map((x, i) => ({ v: i, t: x, off: i > o.plafond }))} /></div><Aide>{v.subjects[w.sujets[k]!.subject] ?? ""}, {w.sujets[k]!.topic}.</Aide><Bilan>{t.bilanPret(gain, interet)}</Bilan></> : null}
    </div>
  );
}
