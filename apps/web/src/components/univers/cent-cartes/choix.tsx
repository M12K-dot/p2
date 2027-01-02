"use client";
import type { ReactNode } from "react";
import { exposants } from "@p2/game/src/cent-cartes/mesure";
import type { cartes } from "@p2/pedagogy/client";
import { useC } from "@/i18n/cent-cartes-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";

/** Un choix en train de se faire. `null` : rien n'est décidé. */
export type Choix = Record<string, unknown> | null;
const debout = (w: cartes.BatailleView) => w.etendards[(1 - w.monCamp) as 0 | 1]!.findIndex((x) => x > 0);
/** Le choix de départ d'une manche : ce que la règle impose, ou rien. */
export function neuf(v: MatchView): Choix {
  if (!v.world || v.me === null) return null;
  if (v.mode === "la-memoire-eclair" && v.variant === "fixe") return { regard: 1 };
  if (v.mode === "la-serie-incomplete" && v.variant === "une-frise") { const w = v.world as cartes.SerieView; return { mur: Math.max(0, w.murs.findIndex((x) => x < w.but)) }; }
  if (v.mode === "le-memo-collectif" && v.variant === "tournant") return { secteur: (v.me + v.round) % (v.world as cartes.CollectifView).secteurs };
  return null;
}
/** Tout est-il décidé ? Le serveur le revérifie de toute façon. */
export const complet = (_v: MatchView, c: Choix): boolean => !!c && Object.values(c).every((x) => x !== undefined);

type Ligne = { cle: string; titre: ReactNode; note?: ReactNode; droite?: ReactNode; on: boolean; choix: Choix; off?: boolean };
/** Des choix à toucher, un par ligne ou par case. */
function Choisir({ nom, liste, set, cols }: { nom: string; liste: Ligne[]; set: (c: Choix) => void; cols?: 2 | 3 }) {
  return <div role="group" aria-label={nom} className={cn("grid gap-2.5", cols === 3 ? "grid-cols-3" : cols === 2 ? "grid-cols-2" : "")}>{liste.map((o) => <button key={o.cle} type="button" className="choix-p" disabled={o.off} aria-pressed={o.on} onClick={() => set(o.choix)}><span className="min-w-0 flex-1"><span className="block font-bold [overflow-wrap:anywhere]">{o.titre}</span>{o.note ? <span className="mt-0.5 block text-[0.9rem] leading-snug">{o.note}</span> : null}</span>{o.droite !== undefined ? <span className="compte shrink-0 text-xl">{o.droite}</span> : null}</button>)}</div>;
}
const Question = ({ children }: { children: ReactNode }) => <h2 className="text-xl">{children}</h2>;
const Aide = ({ children }: { children: ReactNode }) => <p className="leading-snug">{children}</p>;

/** Ce qu'on décide à cette manche, mode par mode. Tout ce que la scène laisse toucher se fait aussi ici, au clavier et à la voix. */
export function Panneau({ v, c, set }: { v: MatchView; c: Choix; set: (c: Choix) => void }) {
  const g = useC(), t = g.c, k = (q: string) => c?.[q], nom = (s: string) => v.subjects[s] ?? s, court = (i: number) => v.seats[i]?.short ?? "";
  const ici = (titre: string, liste: Ligne[], avant?: ReactNode, apres?: ReactNode, cols?: 2 | 3) => <div className="space-y-3.5"><Question>{titre}</Question>{avant ? <Aide>{avant}</Aide> : null}<Choisir nom={titre} liste={liste} set={set} cols={cols} />{apres ? <Aide>{apres}</Aide> : null}</div>;
  switch (v.mode as cartes.CarteMode) {
    case "la-carte-manquante": { const w = v.world as cartes.ManquanteView; return ici(t.plateau, w.plateaux.map((x, i) => ({ cle: `${i}`, titre: t.plateaux[i], note: t.cartes(x.cartes), droite: t.pts(x.points), on: k("taille") === i, choix: { taille: i } })), w.deux ? t.deux : undefined); }
    case "la-memoire-eclair": { const w = v.world as cartes.EclairView, fixe = v.variant === "fixe"; return ici(t.regard, w.regards.flatMap((n, i) => (fixe && i !== 1 ? [] : [{ cle: `${i}`, titre: t.regards[i], note: !fixe && i > 0 && n > w.sable ? t.sec : undefined, droite: g.defi.secondes(n), on: k("regard") === i, choix: { regard: i }, off: !fixe && i > 0 && n > w.sable }])), fixe ? undefined : t.sable(w.sable)); }
    case "le-signal": { const w = v.world as cartes.SignalView; return ici(t.lanterne, w.signaux.map((x, i) => ({ cle: `${i}`, titre: exposants(x.condition), note: <>{nom(x.subject)}. {x.ask ? `${exposants(x.ask)} ` : ""}{t.passent(x.cartes)}</>, on: k("lampe") === i, choix: { lampe: i } }))); }
    case "le-duel-de-reflexes": { const w = v.world as cartes.DuelView; return <>{ici(t.garde, t.bandes.map((x, i) => ({ cle: `${i}`, titre: x, note: w.table.slice(i * 3, i * 3 + 3).map(exposants).join(" · "), on: k("garde") === i, choix: { garde: i } })), w.calme ? t.gardeCalme : t.avance(w.avance))}</>; }
    case "le-jeu-de-correspondance": { const w = v.world as cartes.CorrespondanceView; return ici(t.relie, w.tables.map((x, i) => ({ cle: `${i}`, titre: i ? t.familles : t.paires, note: <>{nom(x.subject)}, {t.cartes(x.cartes)}. {t.parFil(x.points, x.tout)}</>, on: k("table") === i, choix: { table: i } }))); }
    case "la-carte-interdite": { const w = v.world as cartes.InterditeView; return ici(t.ose, w.gains.map((x) => ({ cle: `${x.n}`, titre: t.oser(x.n), droite: t.pts(x.points), on: k("n") === x.n, choix: { n: x.n } })), t.surN(w.cartes, w.pieges)); }
    case "la-serie-incomplete": { const w = v.world as cartes.SerieView, seule = v.variant === "une-frise"; return ici(t.frise, w.series.flatMap((x, i) => (seule && k("mur") !== i ? [] : [{ cle: `${i}`, titre: t.friseN(i + 1), note: w.murs[i]! >= w.but ? t.finie : <>{nom(x.subject)}. {t.trous(x.trous)}</>, droite: `${w.murs[i]}/${w.but}`, on: k("mur") === i, choix: { mur: i } }])), seule ? t.seule : undefined); }
    case "le-memo-collectif": { const w = v.world as cartes.CollectifView, tourne = v.variant === "tournant", la = (i: number) => v.picks.filter((p) => (p.choice as { secteur?: number } | null)?.secteur === i).map((p) => court(p.seat)); return ici(tourne ? t.coinTourne : t.coin, Array.from({ length: w.secteurs }, (_, i) => i).filter((i) => !tourne || k("secteur") === i).map((i) => ({ cle: `${i}`, titre: t.coinN(i + 1), note: la(i).length ? t.pris(la(i).slice(0, 3).join(", ")) : undefined, on: k("secteur") === i, choix: { secteur: i } })), <>{t.lampes(w.lampes, w.but)}. {t.besoin(w.besoin)}</>, undefined, tourne ? undefined : 2); }
    case "la-reconnaissance-sonore": { const w = v.world as cartes.SonoreView; return ici(t.lectures, w.chaque.map((x, i) => ({ cle: `${i}`, titre: t.lecture(i + 1), note: t.chacune(x), on: k("n") === i + 1, choix: { n: i + 1 } }))); }
    case "le-classement-eclair": { const w = v.world as cartes.ClassementEclairView; return ici(t.pile, w.piles.map((x, i) => ({ cle: `${i}`, titre: t.ranger(x.cartes), note: <>{nom(x.subject)}. {exposants(x.ask)}</>, on: k("pile") === i, choix: { pile: i } })), undefined, w.calme || !w.vif ? undefined : t.vif(w.vif)); }
    case "la-bataille-des-cartes": {
      const w = v.world as cartes.BatailleView, cible = k("cible") as number | undefined, carte = k("carte") as number | undefined, en = w.etendards[(1 - w.monCamp) as 0 | 1]!;
      return <div className="space-y-6">{ici(t.arme, w.main.map((x, i) => ({ cle: `${i}`, titre: exposants(x.lu), note: <>{x.ctx ? `${exposants(x.ctx)} ` : ""}{nom(x.subject)}. {t.sue(x.su)}</>, droite: <span className="text-base">{t.force(x.force)}</span>, on: carte === i, choix: { carte: i, cible: cible ?? debout(w) } })))}{ici(t.cible, en.map((x, i) => ({ cle: `${i}`, titre: t.etendard(i + 1), note: x > 0 ? t.tissu(x, w.plein) : t.tombe, on: cible === i, choix: { carte, cible: i }, off: x <= 0 })), undefined, undefined, 3)}</div>;
    }
    case "la-carte-surprise": { const w = v.world as cartes.SurpriseView; return ici(t.dos, t.dosN.map((x, i) => ({ cle: `${i}`, titre: x, on: k("dos") === i, choix: { dos: i } })), w.derniers.length ? t.avant(w.derniers.map((x) => g.defi.effets[x]?.[0] ?? "").join(", ")) : t.secret); }
    case "le-tournoi-de-memoire": { const w = v.world as cartes.TournoiMemoireView; return ici(t.coupOeil, [true, false].map((b) => ({ cle: b ? "b" : "l", titre: b ? t.bref : t.long, note: b ? t.brefAide : t.longAide, droite: b ? "×3" : "×2", on: k("bref") === b, choix: { bref: b } })), <>{t.plateauN(w.cartes)} {v.me !== null ? (w.finale[v.me] ? t.grande : t.repeches) : null}</>); }
    case "le-champion-contre-tous": {
      const w = v.world as cartes.ChampionView;
      if (w.champion === v.me) return ici(t.theme, w.themes.map((x, i) => ({ cle: `${i}`, titre: nom(x), on: k("theme") === i, choix: { theme: i } })), <>{t.toiRoi} {t.themeNow(nom(w.theme))}</>);
      return ici(t.coup, [{ cle: "v", titre: t.vifC, note: t.vifAide, droite: t.pts(w.vif), on: k("coup") === "vif", choix: { coup: "vif" } }, { cle: "f", titre: t.fort, note: t.fortAide, droite: t.pts(w.fort), on: k("coup") === "fort", choix: { coup: "fort" } }], <>{t.porte(court(w.champion))} {t.themeNow(nom(w.theme))}</>);
    }
    case "le-grand-karuta": { const w = v.world as cartes.KarutaView, la = (i: number) => v.picks.filter((p) => (p.choice as { natte?: number } | null)?.natte === i).map((p) => court(p.seat)), a = w.monCamp as 0 | 1, b = (1 - w.monCamp) as 0 | 1; return ici(t.natte, w.restent.map((n, i) => ({ cle: `${i}`, titre: `${t.natteN(i + 1)}, ${n ? t.restent(n).toLowerCase() : t.vide.toLowerCase()}`, note: <>{nom(w.subjects[i]!)}. {t.camps(w.camps[i]![a], w.camps[i]![b])}{la(i).length ? `. ${t.pris(la(i).slice(0, 3).join(", "))}` : ""}</>, on: k("natte") === i, choix: { natte: i }, off: !n })), t.lues(w.lectures)); }
  }
}
