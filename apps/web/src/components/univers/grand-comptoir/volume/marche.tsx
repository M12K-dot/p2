import { nombre } from "../recit";
import type { MarcheView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (e: Ecrit) => e.v.world as MarcheView, pris = (e: Ecrit) => e.c?.t as number | undefined, garde = (e: Ecrit, k: number | undefined) => { const w = monde(e); return k !== undefined && w.round < w.rounds && w.etals[k]!.stock < w.depot; };
/** La caisse se glisse de son étal vers la balance, pour la vendre, ou vers le coffre, pour la garder. */
export const marche: ModeVolume = {
  geste: "glisser",
  points: (e) => {
    const w = monde(e), t = e.t.marche, k = pris(e), c = e.g.c;
    return [...w.etals.map((x, i) => ({ nom: `${e.sujet(x.subject)} ${x.prix}`, long: `${e.lecon(x)}. ${t.cours(x.prix)}${x.stock ? `. ${c.stock(x.stock)}` : ""}${w.caravane === i ? `. ${c.caravane}` : ""}${w.suivante === i ? `. ${c.caravaneDemain}` : ""}`, ouvert: true, choix: { t: i, garde: !!e.c?.garde && garde(e, i) } })), { nom: c.vendre, long: c.vendre, ouvert: k !== undefined, zone: true, choix: { t: k, garde: false } }, { nom: t.garder, long: c.garder, ouvert: garde(e, k), zone: true, choix: { t: k, garde: true } }];
  },
  joue: (at, de, e) => { const n = monde(e).etals.length; if (at < n || de === null || de >= n) return null; const k = at === n + 1; return k && !garde(e, de) ? null : { choix: { t: de, garde: k }, part: true }; },
  touche: (at, e) => { const n = monde(e).etals.length, k = pris(e); if (at < n) return undefined; return k === undefined ? e.c : { t: k, garde: at === n + 1 && garde(e, k) }; },
  titre: (e) => { const w = monde(e), c = e.g.c, k = pris(e); if (k === undefined) return { fort: c.marche, note: w.caravane !== null ? `${e.sujet(w.etals[w.caravane]!.subject)}. ${c.caravane}` : w.suivante !== null ? `${e.sujet(w.etals[w.suivante]!.subject)}. ${c.caravaneDemain}` : w.round >= w.rounds ? c.fin : undefined }; const x = w.etals[k]!; return { fort: e.lecon(x), note: e.c?.garde ? c.garderAide : c.vendreAide(c.caisses(1 + x.stock), x.prix * (1 + x.stock)) }; },
  cours: (e) => ({ at: pris(e), l: monde(e).etals.map((x) => ({ nom: e.sujet(x.subject), h: x.histoire })) }),
  invite: (e) => (e.souris ? e.t.marche.souris : e.t.marche.glisse),
  ordres: (e) => { const k = pris(e), c = e.g.c; return k === undefined || !garde(e, k) ? [] : [{ cle: "garder", titre: c.garder, on: !!e.c?.garde, choix: { t: k, garde: true }, sinon: { t: k, garde: false } }]; },
  bouton: (e) => (e.c ? (e.c.garde ? e.t.marche.garder : e.g.c.vendre) : e.t.marche.choisis),
  dire: (a, e) => ({ garde: e.t.marche.range, monte: `+${a.n ?? 0}`, baisse: `−${Math.abs(a.n ?? 0)}`, gain: `+${nombre(a.n ?? 0)}` } as Record<string, string>)[a.sorte],
};
