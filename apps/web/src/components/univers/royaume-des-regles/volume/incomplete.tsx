import type { royaume } from "@p2/pedagogy/client";
import { num } from "../choix";
import type { Ecrit, ModeVolume } from "./modes";

const RANGS = 5, monde = (c: Ecrit) => c.v.world as royaume.IncompleteView, dossier = (c: Ecrit) => c.r.dossiers[monde(c).dossier]!;
/** « Vitesse (km/h) » : une donnée et son unité. */
const donnee = (c: Ecrit, k: number) => { const [n, u] = dossier(c).d[k]!; return u ? `${n} (${u})` : n; };

/** Cinq rangs sous la poussière, puis les quatre propositions. Un rang découvert garde son nom, au-dessus de ses nombres. */
export const incomplete: ModeVolume = {
  geste: "frotter", sonGeste: "glisse",
  points: (c) => {
    const w = monde(c), x = dossier(c), t = c.r.volume.incomplete;
    return [
      ...w.donnees.map((l, k) => ({ nom: donnee(c, k), long: l ? `${donnee(c, k)}${c.r.colon}${l.map((v, i) => `${x.noms[i]} ${v}`).join(", ")}` : `${t.dust(donnee(c, k))}. ${c.lecon(w.sujets[k]!)}`, ouvert: !l && !w.fini, zone: true, choix: l || w.fini ? null : { demande: k } })),
      ...x.noms.map((n, k) => ({ nom: n, long: `${c.r.act.decide}${c.r.colon}${n}. ${c.lecon(w.sujets[RANGS]!)}`, ouvert: !w.fini, zone: true, choix: w.fini ? null : { tranche: k } })),
    ];
  },
  choisi: (c) => {
    const w = monde(c), k = num(c.d?.demande), n = num(c.d?.tranche); if (k !== null) return { titre: donnee(c, k), sous: c.lecon(w.sujets[k]!), note: c.r.volume.incomplete.costs };
    return n !== null ? { titre: dossier(c).noms[n]!, sous: c.lecon(w.sujets[RANGS]!), note: c.r.act.decideHint(w.vaut) } : { titre: w.fini ? c.r.act.doneAdvice : c.r.volume.incomplete.ask, note: c.r.act.decideHint(w.vaut) };
  },
  /** La question de la reine, toujours en vue. */
  affiche: (c) => <p className="reine-demande">{dossier(c).q}</p>,
  invite: (c) => (c.souris ? c.r.volume.incomplete.mouse : c.r.volume.incomplete.rub), bouton: (c) => { const t = c.r.volume.incomplete; return num(c.d?.tranche) !== null ? t.advise : t.clean; },
  dire: (x, c) => { const t = c.r.volume.incomplete, d = c.r.dossiers[(c.head.world as royaume.IncompleteView).dossier]!; return x.sorte === "revele" ? d.d[x.qui ?? 0]?.[0] : x.sorte === "bonAvis" ? t.right(x.n ?? 0) : x.sorte === "mauvaisAvis" ? t.wrong(d.noms[x.qui ?? 0] ?? "") : undefined; },
};
