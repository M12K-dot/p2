import { nombre } from "../recit";
import type { SolvableView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const VOISINS = 5, monde = (e: Ecrit) => e.v.world as SolvableView, autres = (e: Ecrit) => e.v.seats.filter((s) => !s.me), vide = (e: Ecrit, i: number) => !!monde(e).joueurs[i]?.dette;
/** La facture se lance sous le tampon, dans la presse, ou chez un voisin. En dette, c'est le courrier qu'on lance dans la presse. */
export const solvable: ModeVolume = {
  geste: "lancer",
  points: (e) => {
    const w = monde(e), c = e.g.c, t = e.t.solvable, l = autres(e), dur = c.question(e.g.dur[Math.min(3, e.v.difficulty + 1)]!);
    return [
      { nom: w.dette ? "" : t.tampon, long: `${c.tacheS}. ${e.lecon(w.sujets[0]!)}. ${c.tacheSAide}`, ouvert: !w.dette, zone: true, choix: { act: "tache" } },
      { nom: w.dette ? "" : `${t.presse} +${w.surplus}`, long: `${c.effort}. ${e.lecon(w.sujets[1]!)}. ${dur}. ${c.effortAide(w.surplus)}`, ouvert: !w.dette, zone: true, choix: { act: "effort" } },
      ...Array.from({ length: VOISINS }, (_, k) => { const s = l[k], ok = !!s && !w.dette && w.envoi && !vide(e, s.i); return { nom: s?.short ?? "", long: s ? `${c.envoi} : ${s.short}. ${c.enReserve(w.joueurs[s.i]?.reserve ?? 0)}` : c.envoi, ouvert: ok, discret: true, choix: { act: "envoi", a: s?.i } }; }),
      { nom: w.dette ? c.rachat : "", long: `${c.rachat}. ${e.lecon(w.sujets[0]!)}`, ouvert: w.dette, zone: true, choix: { act: "rachat" } },
    ];
  },
  titre: (e) => {
    const w = monde(e), c = e.g.c, p = e.c?.act, dur = c.question(e.g.dur[Math.min(3, e.v.difficulty + 1)]!); if (w.dette) return { fort: e.lecon(w.sujets[0]!), note: c.rachatAide(w.rachat, -w.reserve) }; if (p === "tache") return { fort: e.lecon(w.sujets[0]!), note: c.tacheSAide }; if (p === "effort") return { fort: e.lecon(w.sujets[1]!), note: `${dur}. ${c.effortAide(w.surplus)}` };
    if (p === "envoi") { const a = e.c?.a as number | undefined; return { fort: e.lecon(w.sujets[2]!), note: `${dur}. ${c.envoiAide}${a === undefined ? "" : ` ${e.v.seats.find((s) => s.i === a)?.short ?? ""} : ${c.enReserve(w.joueurs[a]?.reserve ?? 0)}.`}` }; } return { fort: c.payer(w.facture), note: `${c.enReserve(w.reserve)}. ${c.facRate(w.facture)} ${c.prochaine(w.prochaine)}` };
  },
  invite: (e) => (monde(e).dette ? (e.souris ? e.t.solvable.videSouris : e.t.solvable.vide) : e.souris ? e.t.solvable.souris : e.t.solvable.glisse),
  ordres: (e) => { const w = monde(e); return w.dette || !w.envoi ? [] : autres(e).slice(VOISINS, VOISINS + 8).map((s) => ({ cle: `${s.i}`, titre: s.short, note: e.g.c.enReserve(w.joueurs[s.i]?.reserve ?? 0), on: e.c?.a === s.i, choix: { act: "envoi", a: s.i }, off: vide(e, s.i) })); },
  bouton: (e) => { const c = e.g.c, p = e.c?.act; return p === "tache" ? c.tacheS : p === "effort" ? c.effort : p === "envoi" ? c.envoi : p === "rachat" ? c.rachat : e.t.solvable.choisis; },
  dire: (a, e) => { const t = e.t.solvable; return ({ paye: t.paye, effort: `+${nombre(a.n ?? 0)}`, envoi: t.recue, perdu: t.perdu, due: `−${nombre(a.n ?? 0)}`, rachat: `+${nombre(a.n ?? 0)}`, retour: t.retour, dette: t.dette } as Record<string, string>)[a.sorte]; },
};
