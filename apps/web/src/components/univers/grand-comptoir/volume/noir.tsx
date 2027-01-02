import type { NoirView } from "../vues";
import type { Ecrit, ModeVolume } from "./modes";

const LETTRES = "ABCDEF", monde = (e: Ecrit) => e.v.world as NoirView, l = (k: number) => LETTRES[k]!;
/** Le billet de la main que le choix tient : celui qu'on vérifie, ou celui qu'on donne. */
const tenu = (e: Ecrit) => (e.c?.verifie ?? e.c?.donne) as number | undefined, plein = (e: Ecrit) => monde(e).achats.length >= monde(e).achatsMax;
const un = (e: Ecrit, i: number) => (monde(e).billets[i]!.su === null ? { verifie: i } : { donne: i, prend: undefined });
/** Un billet se glisse sur la lampe, pour le vérifier, ou sur un billet de la corde, pour l'échanger. Une caisse se touche : on l'achète. */
export const noir: ModeVolume = {
  geste: "glisser",
  points: (e) => {
    const w = monde(e), c = e.g.c, k = tenu(e), su = (b: NoirView["billets"][number]) => (b.su === null ? c.inconnu : b.su ? c.vrai : c.faux);
    return [
      ...w.billets.map((b, i) => ({ nom: `${l(b.a)} > ${l(b.b)}`, long: `${c.dit(l(b.a), l(b.b))}. ${su(b)}. ${e.lecon(b)}`, ouvert: true, choix: un(e, i) })),
      ...w.table.map((b, j) => ({ nom: `${l(b.x)}\u00a0${l(b.y)}`, long: `${c.echanger} : ${c.parle(l(b.x), l(b.y))}. ${e.lecon(b)}`, ouvert: w.billets.length > 0, choix: { donne: k ?? 0, prend: j } })),
      ...[...LETTRES].map((x, i) => ({ nom: "", long: `${c.acheter} : ${c.caisse(x)}${w.achats.includes(i) ? `. ${c.prisN}` : ""}`, ouvert: !w.achats.includes(i) && !plein(e), choix: { achete: i } })),
      { nom: k !== undefined && w.billets[k]?.su === null ? c.verifier : "", long: c.verifier, ouvert: k !== undefined && w.billets[k]?.su === null, zone: true, choix: { verifie: k } },
    ];
  },
  joue: (at, de, e) => { const w = monde(e), B = w.billets.length, T = w.table.length; if (de === null || de >= B || at < B) return null; if (at === B + T + 6) return w.billets[de]!.su === null ? { choix: { verifie: de }, part: true } : null; return at < B + T ? { choix: { donne: de, prend: at - B }, part: true } : null; },
  touche: (at, e) => { const w = monde(e), B = w.billets.length, T = w.table.length, k = tenu(e); if (at < B) return un(e, at); if (at < B + T) return { donne: k ?? 0, prend: at - B }; return at < B + T + 6 ? undefined : k === undefined || w.billets[k]!.su !== null ? e.c : { verifie: k }; },
  titre: (e) => {
    const w = monde(e), c = e.g.c, p = e.c, k = tenu(e), b = k === undefined ? undefined : w.billets[k]; if (p?.achete !== undefined) return { fort: c.caisse(l(p.achete as number)), note: c.achats(w.achats.length, w.achatsMax) };
    if (p?.prend !== undefined) { const t = w.table[p.prend as number]!; return { fort: e.t.noir.troc(`${l(b!.a)} > ${l(b!.b)}`, c.parle(l(t.x), l(t.y))), note: e.lecon(t) }; } if (b) return { fort: `${c.dit(l(b.a), l(b.b))}.`, note: b.su === null ? e.lecon(b) : b.su ? c.vrai : c.faux }; return { fort: e.t.noir.nuit, note: c.mensonge(w.faux) };
  },
  invite: (e) => (e.c?.donne !== undefined && e.c.prend === undefined ? (e.souris ? e.t.noir.troqueSouris : e.t.noir.troque) : e.souris ? e.t.noir.souris : e.t.noir.glisse),
  bouton: (e) => (!e.c || (e.c.donne !== undefined && e.c.prend === undefined) ? e.t.noir.choisis : e.c.achete !== undefined ? e.t.noir.achete(l(e.c.achete as number)) : e.c.verifie !== undefined ? e.g.c.verifier : e.g.c.echanger),
  dire: (a, e) => ({ achete: e.t.noir.reservee(l(a.n ?? 0)), vrai: e.g.c.vrai, faux: e.t.noir.contraire, troc: e.t.noir.change, gain: `+${a.n ?? 0}` } as Record<string, string>)[a.sorte],
};
