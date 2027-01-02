import type { sceaux } from "@p2/pedagogy/client";
import { ACTE, Loi } from "../barrieres";
import { cadreIcone, type Draft } from "../lignes";
import { alerte } from "../narration";
import type { Ecrit, ModeVolume, Ordre } from "./modes";

const monde = (c: Ecrit) => c.v.world as sceaux.BarrieresView, m = (c: Ecrit) => c.m["la-loi-des-barrieres"], moi = (c: Ecrit) => monde(c).moi;
const COULEUR: Record<string, string> = { mission: "#ffe08a", duel: "#ff8a72", equipe: "#ff8a72", territoire: "#e6ff7a", defense: "#7de3ff", capture: "#ffe27a", mosaique: "#c9a4ff", survie: "#f6c9a0", embuscade: "#ff8fc4", conditions: "#8fe08a", aller: "#8fd8ff" };
/** Un accord, une loi ou un don partent avec l'action : ils se gardent, toujours dans le même ordre. */
const garde = (d: Draft, x: Record<string, unknown>): Draft => { const q = { ...d, ...x } as Record<string, unknown>, o: Record<string, unknown> = {}; for (const k of ["pol", "loi", "don"]) if (q[k] !== undefined) o[k] = q[k]; for (const k of ["act", "on", "to", "handicap"]) if (x[k] !== undefined) o[k] = x[k]; return o; };
const act = (c: Ecrit) => c.d?.act as string | undefined, ici = (c: Ecrit) => !!act(c) && act(c) !== "aller", autres = (c: Ecrit) => c.v.seats.filter((s) => !s.me).map((s) => s.i);
const allie = (c: Ecrit, i: number) => { const w = monde(c), me = c.v.me === null ? null : w.joueurs[c.v.me]!.alliance; return me !== null && w.joueurs[i]!.alliance === me; }, rompt = (c: Ecrit) => (c.d?.pol as { k?: string } | undefined)?.k === "rompre";
const rivaux = (c: Ecrit) => { const w = monde(c), z = moi(c)?.colonie; return z === undefined || w.zones[z]!.treve ? [] : autres(c).filter((i) => w.joueurs[i]!.colonie === z && (!allie(c, i) || rompt(c))); };
const ensemble = (c: Ecrit) => { const w = monde(c), z = moi(c)?.colonie; return w.ouverts.includes("equipe") && !rompt(c) && autres(c).some((i) => w.joueurs[i]!.colonie === z && allie(c, i)); };
const nomZ = (c: Ecrit, z: number, k: 0 | 1 = 1) => c.t.loi.colonies[monde(c).zones[z]!.code]![k];
const tenue = (c: Ecrit, z: sceaux.BarrieresView["zones"][number]) => { const u = c.t.loi.ui, t = z.tenue, w = monde(c), me = c.v.me; return !t ? "" : t.joueur === me || (me !== null && t.alliance !== null && t.alliance === w.joueurs[me]!.alliance) ? u.mine : t.joueur !== null ? u.held(c.nom(t.joueur)) : u.heldBy; };
/**
 * La carte des colonies. De loin, on touche une île pour y passer ; on touche la sienne pour y descendre et choisir quoi y faire.
 * Les accords et les lois s'écrivent dans leur feuille, qui s'ouvre par-dessus la carte.
 */
export const loi: ModeVolume = {
  geste: "toucher", sonGeste: "geste",
  points: (c) => {
    const w = monde(c), me = moi(c), u = c.t.loi.ui, bas = ici(c), r = rivaux(c);
    return [...w.zones.map((z, i) => { const chez = i === me?.colonie, n = w.joueurs.filter((j) => j.colonie === i).length, ouvert = chez || (!bas && z.passage), local = act(c);
      return { nom: chez && bas ? "" : chez ? m(c).chezToi : nomZ(c, i, 0), discret: bas, zone: true, alerte: w.evenement?.colonie === i && w.evenement.k === "offrande", long: [nomZ(c, i), chez ? m(c).chezToi : "", c.lecon(z), u.level[z.difficulte], z.fermee ? u.closed : chez || z.passage ? u.people(n) : me && z.seuil > me.points ? u.need(z.seuil) : u.far, tenue(c, z)].filter(Boolean).join(". "), ouvert, choix: chez ? (bas && local && !["duel", "equipe"].includes(local) ? c.d : garde(c.d, { act: "mission" })) : garde(c.d, { act: "aller", to: i }) }; }),
      ...autres(c).map((i) => { const ok = bas && r.includes(i), x = w.joueurs[i]!.valeur; return { nom: ok ? c.nom(i) : "", discret: !ok, long: [c.t.loi.actes.duel![0] + c.t.colon + c.nom(i), x === null ? "" : u.worth(x)].filter(Boolean).join(". "), ouvert: ok && (w.ouverts.includes("duel") || (act(c) === "equipe" && ensemble(c))), choix: garde(c.d, { act: act(c) === "equipe" && ensemble(c) ? "equipe" : "duel", on: i }) }; })];
  },
  choisi: (c) => {
    const w = monde(c), me = moi(c), l = c.t.loi, u = l.ui, a = act(c); if (!a || !me) return null; if (a === "aller") { const k = c.d!.to as number, z = w.zones[k]!; return { titre: nomZ(c, k), sous: l.colonies[z.code]![2], note: [`${c.lecon(z)}, ${u.level[z.difficulte]!.toLowerCase()}`, tenue(c, z), l.actes.aller![1]].filter(Boolean).join(". "), teinte: COULEUR.aller }; }
    const z = w.zones[me.colonie]!, on = typeof c.d?.on === "number" ? c.d.on : null, x = on === null ? null : w.joueurs[on]!.valeur, h = a === "conditions" ? l.handicaps[c.d!.handicap as string] : undefined; return { titre: on === null ? l.actes[a]![0] : `${l.actes[a]![0]}${c.t.colon}${c.nom(on)}`, sous: a === "mosaique" ? undefined : c.lecon(z), note: [x === null ? "" : `${u.worth(x)}.`, a === "survie" && me.cagnotte ? `${u.purse(me.cagnotte)}.` : "", h ? `${h[0]}${c.t.colon}${h[1]}` : l.actes[a]![1]].filter(Boolean).join(" "), teinte: COULEUR[a] };
  },
  vide: (c) => m(c).choose, invite: (c) => m(c).invite, charge: (c) => m(c).load, bouton: (c) => (act(c) === "aller" ? m(c).go : m(c).agir),
  rang: (c) => {
    const w = monde(c), me = moi(c), l = c.t.loi, a = act(c); if (!me || c.v.me === null || !ici(c)) return []; if (a === "conditions") return (["sans-indice", "plus-dur", "les-deux"] as const).map((h) => ({ key: h, label: l.handicaps[h]![0], note: l.handicaps[h]![1], on: c.d?.handicap === h, choix: garde(c.d, { act: "conditions", handicap: h }) }));
    const z = w.zones[me.colonie]!, r = rivaux(c), on = typeof c.d?.on === "number" && r.includes(c.d.on) ? c.d.on : r[0], un = (k: string, choix: Record<string, unknown>): Ordre => ({ key: k, label: l.actes[k]![0], note: l.actes[k]![1], icone: cadreIcone(ACTE[k]!, COULEUR[k]!), on: a === k, choix: garde(c.d, choix) }), L: Ordre[] = [un("mission", { act: "mission" })];
    if (on !== undefined && w.ouverts.includes("duel")) L.push(un("duel", { act: "duel", on })); if (on !== undefined && ensemble(c)) L.push(un("equipe", { act: "equipe", on })); for (const k of ["territoire", "defense", "capture", "mosaique", "survie", "embuscade", "conditions"] as const) if (w.ouverts.includes(k) && (k !== "capture" || (z.relique && !me.relique))) L.push(un(k, { act: k, ...(k === "conditions" ? { handicap: "sans-indice" } : {}) })); return L;
  },
  ordres: (c) => (c.v.me === null || !ici(c) ? [] : act(c) === "conditions" ? [{ key: "retour", label: m(c).retour, on: false, choix: garde(c.d, { act: "mission" }) }] : [{ key: "carte", label: m(c).carte, on: false, choix: garde(c.d, {}) }]),
  panneau: (c, set) => { const w = monde(c), me = moi(c); if (!me || c.v.me === null) return null; const n = w.offres.filter((o) => o.a === c.v.me && !allie(c, o.de)).length, d = c.d as Record<string, unknown> | null; return { label: m(c).feuille, pastille: n || undefined, pris: !!(d?.pol || d?.loi || d?.don), corps: <Loi v={c.v} d={c.d} set={(x) => set(garde(x, { act: x?.act, on: x?.on, to: x?.to, handicap: x?.handicap }))} touch={() => {}} feuille /> }; },
  detail: (c) => { const w = c.head.world as sceaux.BarrieresView, u = c.t.loi.ui, nom = (z: number) => c.t.loi.colonies[w.zones[z]!.code]![1]; return <>{w.evenement ? <span className="text-[var(--v-accent)]">{alerte(c.t, w.evenement.k, nom(w.evenement.colonie))}</span> : w.annonce ? <span className="opacity-85">{u.next(alerte(c.t, w.annonce.k, nom(w.annonce.colonie)))}</span> : null}</>; },
  dire: (x, c) => { if (x.sorte !== "mot") return undefined; const n = x.n ?? 0, l = c.t.loi; return n >= 40 ? l.lois[["transfert", "passage", "pacte", "registre", "mission", "seuil", "epreuves", "treve", "prime", "victoire"][n - 40] ?? ""]?.[0] : n >= 20 ? l.evenements[["eclipse", "maree", "chasse", "calme", "offrande"][n - 20] ?? ""]?.[0] : m(c).mots[n as 0]; },
};
