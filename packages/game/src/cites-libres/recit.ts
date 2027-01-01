import type { cites as P } from "@p2/pedagogy/client";
import { ARGUMENT, BIEN, EVENEMENT, GENE, GENRE, JAUGE, METIER, MOTIF, OBSTACLE, PROJET, SAISON, SPEC, TACHE, TRAVAIL, TROUPE, type Nom } from "./icones";
import { C, teinte } from "./iso";
import type { CitesEvent, CitesModel, CitesSound } from "./types";

/**
 * Ce qu'une manche donne à voir, en gestes simples, sans rien savoir du moteur d'images. Les essais y
 * lisent la règle du raté : son propre raté d'abord, seul, et rien ne part jamais de qui a raté.
 */
export type Trait =
  | { g: "vole"; de: string; a: string; signe: Nom; c: string; qui?: number; txt?: string }
  | { g: "dit"; a: string; txt: string; signe?: Nom; c?: string }
  | { g: "eclat"; a: string; c: string }
  | { g: "secoue"; id: string }
  | { g: "bandeau"; txt: string; signe: Nom; c: string }
  | { g: "vent" } | { g: "gronde" }
  | { g: "son"; n: CitesSound };
/** `rate`, `retenue` : ma réponse ; `avant` : ce que font ceux qui ont réussi ; `apres` : ce que cela change, une fois la scène à jour. */
export type Recit = { rate: boolean; retenue: boolean; avant: Trait[]; apres: Trait[][] };

/** Ce qu'un élève qui a réussi envoie, et où. `null` : l'événement n'est pas un geste d'élève. */
function geste(m: CitesModel, e: CitesEvent): Trait[] | null {
  if (e.s === undefined) return null; const w = m.world as Record<string, never>, t = `t${e.t}`, n = e.n ?? 0, v = (a: string, signe: Nom, c: string, txt?: string): Trait[] => [{ g: "vole", de: `s${e.s}`, a, signe, c, qui: e.s!, ...(txt ? { txt } : {}) }], M = m.mots;
  switch (e.k) {
    case "expedition": { const x = m.world as P.ConqueteView, c = x.ens[e.o ?? 0]!; return v(t, MOTIF[c.motif]!, teinte(c.teinte), `+${n}`); }
    case "discours": return v(t, EVENEMENT[e.o ?? 0]!, C.corail);
    case "pierre": return v(t, "pierre", "#7f7a96");
    case "autre-plan": return v(t, "chantier", C.terre);
    case "produit": return v(t, BIEN[e.t!]!, C.bois, `+${n}`);
    case "halle-vide": return [{ g: "dit", a: `h${e.t}`, txt: "0", signe: BIEN[e.t!]! }];
    case "troc": return [...v(`h${e.t}`, BIEN[e.o!]!, C.terre), { g: "vole", de: `h${e.t}`, a: `s${e.s}`, signe: BIEN[e.t!]!, c: C.or, txt: `+${n}` }];
    case "livre": return v(`c${e.t}`, "livrer", C.corail, `+${n}`);
    case "bulletin": return v(`loi${n}`, "voix", C.corail);
    case "charge": { const c = (m.world as P.GuerresView).ens[e.o ?? 0]!; return v(t, TROUPE[n]!, teinte(c.teinte)); }
    case "convainc": return v(t, "entente", "#c4567c");
    case "voyage": if (e.o !== undefined) return v(t, BIEN[e.o]!, "#2f7f96", n > 0 ? `+${n}` : undefined); return saison(m, e);
    case "seme": case "recolte": case "batit": return saison(m, e);
    case "harpon": return v("boss", "harpon", C.corail, `−${n}`);
    case "paravent": return v(t, "paravent", "#3b82b8");
    case "etincelle": return v(t, "lanterne", "#e08a1c");
    case "metier": return v(`m${n}`, METIER[n]!, C.corail, M.metiers[n]);
    case "evolue": return [{ g: "dit", a: `s${e.s}`, txt: M.branches[n]?.[e.t!] ?? "", signe: METIER[n]! }, { g: "eclat", a: `s${e.s}`, c: C.or }];
    case "talent": return v(t, METIER[n]!, C.corail);
    case "tache": return v(t, TACHE[(m.world as P.MissionsView).taches[e.t!]!.genre]!, C.corail);
    case "touche-juste": return v(t, ARGUMENT[n]!, "#c4567c"); case "parle": return v(t, ARGUMENT[n]!, "#3b82b8");
    case "projet": return v(t, PROJET[n]!, "#4f8a4a");
    default: void w; return null;
  }
}
/** Chacun cultive sa propre île : on ne voit de près que la sienne. */
function saison(m: CitesModel, e: CitesEvent): Trait[] { const k = e.t ?? 0, mine = e.s === m.me, txt = e.n ? `+${e.n}` : ""; return mine ? [{ g: "vole", de: `s${e.s}`, a: `t${k}`, signe: TRAVAIL[k]!, c: C.corail, qui: e.s!, ...(txt ? { txt } : {}) }] : [{ g: "dit", a: `s${e.s}`, txt: txt || m.mots.travaux[k]!, signe: TRAVAIL[k]! }]; }

/** Ce que la manche change, dit par le décor. */
function suite(m: CitesModel, e: CitesEvent): Trait[] {
  const M = m.mots, t = `t${e.t}`, n = e.n ?? 0, o = e.o ?? 0, son = (s: CitesSound): Trait => ({ g: "son", n: s }), dit = (a: string, txt: string, signe?: Nom, c?: string): Trait => ({ g: "dit", a, txt, ...(signe ? { signe } : {}), ...(c ? { c } : {}) }), ici = (c: string, a = t): Trait => ({ g: "eclat", a, c }), grand = (txt: string, signe: Nom, c: string): Trait => ({ g: "bandeau", txt, signe, c });
  switch (e.k) {
    case "ile-prise": case "ile-basculee": { const c = (m.world as P.ConqueteView).ens[o]!; return [ici(teinte(c.teinte)), dit(t, `+${n}`, MOTIF[c.motif]!, teinte(c.teinte)), son("bois")]; }
    case "semaine": return [grand(M.semaine, "sablier", C.indigo), son("cloche")];
    case "rallie": return [ici(C.or), dit(t, M.evenements[o]!, EVENEMENT[o]!), son("feuille")];
    case "adopte": return [grand(M.evenements[o]!, EVENEMENT[o]!, C.corail), son("bravo")];
    case "etage": return [ici(C.or), dit(t, M.batiments[o]!, "chantier"), son("pierre")];
    case "charme": return [dit("but", `${M.charme} ${n}`, "etoile", "#c98a1c")];
    case "denonce": return [{ g: "vole", de: `c${o}`, a: `c${e.t}`, signe: "rompre", c: "#a06a86" }, son("feuille")];
    case "offre": return [{ g: "vole", de: `c${o}`, a: `c${e.t}`, signe: GENRE[n]!, c: "#7d6a9c" }, son("feuille")];
    case "traite": return [{ g: "vole", de: `c${o}`, a: `c${e.t}`, signe: GENRE[n]!, c: "#c98a1c" }, { g: "vole", de: `c${e.t}`, a: `c${o}`, signe: GENRE[n]!, c: "#c98a1c", txt: M.genres[n]! }, son("cloche")];
    case "reception": return [dit(`c${o}`, `+${n}`, "recevoir"), son("pieces")];
    case "revenu": return [dit(`c${o}`, `+${n}`, "ecu", "#c98a1c"), son("pieces")];
    case "terme": return [ici(C.or, `c${o}`), ici(C.or, `c${e.t}`), dit(`c${o}`, `+${n}`, "coche"), dit(`c${e.t}`, `+${n}`, "coche"), son("bravo")];
    case "rupture": return [dit(`c${e.t}`, `+${n}`, "ecu", "#c98a1c"), dit(`c${o}`, "±0", "rompre"), son("feuille")];
    case "elue": return [grand(M.figures[n]!, "voix", C.corail), ici(C.or, "chef"), son("bravo")];
    case "loi": return [grand(M.lois[n]!, "loi", C.indigo), son("vote")];
    case "loi-sortie": return [dit("but", M.lois[n]!, "clos", "#7d6a9c")];
    case "jauge-monte": return [dit(t, `+${n}`, JAUGE[e.t!]!, "#2f8f6a"), son("souffle")];
    case "jauge-baisse": return [dit(t, `−${n}`, JAUGE[e.t!]!, "#c9583a")];
    case "pas-siege": return [grand(M.personne, "loi", "#7d6a9c")];
    case "besoin": return [dit(t, `−${n}`, JAUGE[e.t!]!, "#c9583a"), { g: "secoue", id: `j${e.t}` }, son("pas")];
    case "pont": { const c = (m.world as P.GuerresView).ens[o]!; return [{ g: "secoue", id: `etendard${e.t}` }, ici(teinte(c.teinte), `e${e.t}`), son("pas")]; }
    case "pont-nul": return [dit(`e${e.t}`, M.pont, "treve")];
    case "porte": { const c = (m.world as P.GuerresView).ens[o]!; return [grand(M.guilde(c), MOTIF[c.motif]!, teinte(c.teinte)), son("porte"), ici(teinte(c.teinte), `e${e.t}`)]; }
    case "charte": return [grand(M.specs[n]!, SPEC[n]!, C.corail), son("bravo")];
    case "recrue": return [ici(C.or), dit(t, M.metiers[n]!, METIER[n]!, "#2f8f6a"), son("bravo")];
    case "recrue-hors": return [dit(t, M.metiers[n]!, METIER[n]!), son("porte")];
    case "ami": return [dit(t, M.elan, "entente", "#c4567c")];
    case "depart": return [dit(t, M.metiers[n]!, "voyager", "#7d6a9c"), son("pas")];
    case "arrivage": return [dit(t, `+${n}`, BIEN[o]!, "#2f8f6a"), son("vole")];
    case "penurie": return [dit(t, `−${n}`, BIEN[o]!, "#c9583a")];
    case "rallumee": return [ici("#ffc862"), dit(t, M.gagne(1), "lanterne", "#e08a1c"), son("bravo")];
    case "blesse": return [{ g: "secoue", id: "grondeur" }, dit("boss", `−${n}`, "harpon", C.corail), son("tonnerre")];
    case "tenu": return [ici("#9fd0e6"), dit(t, M.elan, "paravent", "#3b82b8"), son("bois")];
    case "noyee": return [{ g: "secoue", id: `ile${e.t}` }, ici(C.brume), son("chute")];
    case "gronde": return [{ g: "gronde" }, grand(M.grondeur, "brume", C.indigo), son("tonnerre")];
    case "franchi": return [ici(C.or), dit("pas", M.obstacles[n]!, OBSTACLE[n]!, "#2f8f6a"), son("bravo")];
    case "tache-finie": return [ici(C.or), dit(t, M.gagne(1), "coche", "#2f8f6a"), son("bois")];
    case "elan": return [dit("convoi", M.elan, "feu", C.corail), son("souffle")];
    case "etape": return [{ g: "secoue", id: "convoi" }, ici(C.or, "convoi"), son("vole")];
    case "nouvelle-loi": return [grand(`${M.neuf} : ${M.nouvelles[n]}`, "voix", C.foret), son("bravo")];
    case "gene": return [dit("but", M.genes[n]!, GENE[n]!, C.corail), son("vote")];
    case "convaincu": return [ici(C.herbe), dit(t, M.elan, "coche", "#2f8f6a"), son("bravo")];
    case "loi-tombe": return [{ g: "secoue", id: "table" }, grand(M.chute, GENE[n]!, C.corail), son("chute")];
    case "girouette": return [{ g: "secoue", id: "girouette:p" }, son("vent")];
    case "saison": return [grand(M.saisons[n]!, SAISON[n]!, C.indigo), son("vent")];
    case "fait": return [ici(C.herbe), dit(t, M.projets[n]!, PROJET[n]!, "#2f8f6a"), son("bravo")];
    case "vent": return [{ g: "vent" }, grand(M.vent, "vent", "#3b82b8"), son("vent")];
    case "seche": return [ici(C.sable)];
    case "reverdit": return [ici(C.herbe), son("feuille")];
    case "tient": return [grand(M.tient, "etoile", "#2f8f6a")];
    case "monde-attend": return [grand(M.attend, "sablier", "#7d6a9c")];
    case "fondee": return [grand(M.fondee, "cle", C.foret), son("bravo")];
    case "chasse": return [grand(M.chassee, "soleil", C.foret), son("bravo")];
    default: return [];
  }
}
/** Les événements que la scène n'a pas à montrer comme une suite. */
export const MUETS = new Set(["rate", "retenue"]);
/** Combien de suites à la fois : au-delà, la manche serait trop longue à regarder. */
const FOIS = 6;
export function raconter(m: CitesModel, ev: readonly CitesEvent[]): Recit {
  const avant: Trait[] = [], tas: Trait[][] = []; let last = "", lot: Trait[] = [], fois = 0;
  // les gestes d'élèves d'abord : le mien, puis les autres
  for (const e of [...ev].sort((a, b) => Number(b.s === m.me && m.me !== null) - Number(a.s === m.me && m.me !== null))) avant.push(...(geste(m, e) ?? []));
  for (const e of ev) { if (MUETS.has(e.k) || e.s !== undefined) continue; const x = suite(m, e); if (!x.length) continue; if (e.k !== last || fois >= FOIS) { if (lot.length) tas.push(lot); lot = []; fois = 0; } lot.push(...(fois ? x.filter((q) => q.g !== "son") : x)); last = e.k; fois++; }
  if (lot.length) tas.push(lot);
  // les petites suites vont ensemble, un grand bandeau attend son tour
  const apres: Trait[][] = []; for (const l of tas) { const b = l.some((q) => q.g === "bandeau"), p = apres[apres.length - 1]; if (p && !(b && p.some((q) => q.g === "bandeau")) && p.length + l.length <= 8) p.push(...l); else apres.push([...l]); }
  return { rate: m.me !== null && ev.some((e) => e.k === "rate" && e.s === m.me), retenue: ev.some((e) => e.k === "retenue"), avant, apres };
}
