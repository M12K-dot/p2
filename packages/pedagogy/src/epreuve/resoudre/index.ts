import { type Corrige, nettoie, sujet } from "../extraire";
import type { Loc } from "../../arcade";
import type { Matiere } from "../programmes";
import { ALGEBRE } from "./algebre";
import { ANALYSE } from "./analyse";
import { DIVERS, UNITES_S as UNITES } from "./divers";
import { GEOMETRIE } from "./geometrie";
import { canon, plat } from "../texte";
import { lire, valeur } from "../formel";
import { PHYSIQUE_PLUS } from "./physique-plus";
import { CHIMIE_PLUS, zNomme } from "./chimie-plus";
import { MATHS_PLUS } from "./maths-plus";
import { COLLEGE } from "./maths-college";
import { PCT_MATHS } from "./maths-college";
import { MATHS_SUITE, serieDite } from "./maths-suite";
import { CHIMIE_SUITE, PHYSIQUE_SUITE } from "./sciences-suite";
import { MATHS_SUITE2 } from "./maths-suite2";
import { CHIMIE_SUITE2, PHYSIQUE_SUITE2 } from "./sciences-suite2";
import { CHIMIE_SUITE3, MATHS_SUITE3, PHYSIQUE_SUITE3, indices } from "./suite3";
import { LYCEE } from "./maths-lycee";
import { CHIMIE, NUCLEAIRE } from "./chimie";
import { PHYSIQUE } from "./physique";

export type { Corrige };
const SOLVEURS = { MATH: [...MATHS_SUITE3, ...MATHS_SUITE2, ...MATHS_SUITE, ...LYCEE, ...COLLEGE, ...MATHS_PLUS, ...DIVERS, ...GEOMETRIE, ...ANALYSE, ...ALGEBRE], PHYSICS: [...PHYSIQUE_SUITE3, ...PHYSIQUE_SUITE2, ...PHYSIQUE_SUITE, ...NUCLEAIRE, ...PHYSIQUE_PLUS, ...PHYSIQUE, ...UNITES], CHEMISTRY: [...CHIMIE_SUITE3, ...CHIMIE_SUITE2, ...CHIMIE_SUITE, ...CHIMIE_PLUS, ...CHIMIE], PCT: [...CHIMIE_SUITE3, ...PHYSIQUE_SUITE3, ...CHIMIE_SUITE2, ...PHYSIQUE_SUITE2, ...CHIMIE_SUITE, ...PHYSIQUE_SUITE, ...CHIMIE_PLUS, ...CHIMIE, ...PHYSIQUE_PLUS, ...PHYSIQUE, ...UNITES, ...PCT_MATHS] };

/** « Quel est, en dm³, le volume… » : la réponse est donnée dans l'unité demandée. */
const UNITES_DEM: Record<string, Record<string, number>> = { "cm³": { "dm³": 1e-3, L: 1e-3, "m³": 1e-6, mL: 1 }, "m³": { "dm³": 1e3, L: 1e3, "cm³": 1e6 }, "dm³": { L: 1, "cm³": 1e3, "m³": 1e-3 }, "cm²": { "m²": 1e-4, "dm²": 1e-2 }, "m²": { "cm²": 1e4, ha: 1e-4, "dm²": 100 }, cm: { m: 0.01, km: 1e-5, mm: 10 }, m: { km: 1e-3, cm: 100, mm: 1e3 }, g: { kg: 1e-3 }, kg: { g: 1e3 } };
const unite = (c: Corrige, q: string): Corrige => {
  const m = /(?:^|[ ,(])(?:en|in) (dm\^?3|cm\^?3|m\^?3|litres?|liters?|ml|dm\^?2|cm\^?2|m\^?2|hectares?|ha|km|kilometres?|cm|centimetres?|mm|metres?|m|kg|g)(?![a-z\/^\d])/.exec(q); if (!m) return c;
  const u = m[1]!.replace(/\^?3/, "³").replace(/\^?2/, "²").replace(/^lit.*/, "L").replace("ml", "mL").replace(/^hect.*/, "ha").replace(/^kilom.*/, "km").replace(/^centim.*/, "cm").replace(/^metres?/, "m"), r = /^((?:[^=;]*= )?)(\d[\d ]*(?:,\d+)?) (cm³|m³|dm³|cm²|m²|cm|m|g|kg)$/.exec(c.reponse); if (!r || r[3] === u) return c;
  const k = UNITES_DEM[r[3]!]?.[u]; if (!k) return c;
  const v = Number((Number(r[2]!.replace(/ /g, "").replace(",", ".")) * k).toPrecision(12)).toLocaleString("fr-FR", { maximumFractionDigits: 6 }).replace(/[\u202f\u00a0]/g, " ");
  return { ...c, reponse: `${r[1]}${v} ${u}`, etapes: [...c.etapes, `${r[2]} ${r[3]} = ${v} ${u}`] };
};

/** En anglais : point décimal, virgule entre deux valeurs. */
const anglais = (c: Corrige, l: Loc): Corrige => {
  const t = (x: string) => (l === "en" ? x.replace(/(\d),(?=\d)/g, "$1.").replace(/ ; /g, ", ") : x);
  return { ...c, reponse: t(c.reponse), etapes: c.etapes.map(t) };
};

/** Corrigé calculé avec les données de l'épreuve, ou null : on n'invente jamais une réponse. */
export function resoudre(d: { texte: string; enonce: string; /** Questions précédentes du même exercice, dans l'ordre. */ avant?: readonly string[]; /** Résultats déjà trouvés dans l'exercice. */ resultats?: string; locale: Loc; matiere: Matiere; level: string }): Corrige | null {
  const m = /^([\s\S]+?)\n(\(?[aAi][).]\s[\s\S]+)$/.exec(d.texte);
  if (m) {
    const tige = m[1]!.replace(/\s*[:=]?\s*$/, ""), ex = /^(?:le nombre|l'expression|le resultat de|la valeur de|the value of|le produit|la somme)\s+(.+?)\s+(?:est|vaut|is|s'ecrit)\b/i.exec(tige.replace(/é/g, "e")), c = resoudre({ ...d, texte: ex ? `Calculer : ${ex[1]}` : tige }), o = m[2]!.split("\n").map((l) => /^\(?(\w{1,3})[).]\s*(.*)$/.exec(l)).filter((x) => !!x);
    if (!c) return null;
    const juste = o.filter((x) => memeValeur(c.reponse, x[2]!));
    return juste.length === 1 ? { ...c, reponse: `${juste[0]![1]}) ${juste[0]![2]}` } : null;
  }
  const direct = essayer(d, d.enonce);
  // Une donnée peut avoir été posée dans une question précédente (« Construire le triangle IJK rectangle en I… »).
  if (direct) return direct;
  // On remonte de la question la plus proche à la plus lointaine : la donnée la plus récente est la bonne.
  const av = (d.avant ?? []).slice(-8);
  for (let k = 1; k <= av.length; k++) { const c = essayer(d, `${d.enonce}\n${av.slice(-k).join("\n")}`); if (c) return c; }
  return d.resultats ? essayer(d, `${d.enonce}\n${av.join("\n")}\n${d.resultats}`) : null;
}
/** La réponse calculée et une réponse proposée désignent-elles la même chose ? */
function memeValeur(a: string, b: string): boolean {
  const net = (x: string) => canon(x).toLowerCase().replace(/^.*?(?:=|→|≈)\s*/, "").replace(/\s+/g, "").replace(/−/g, "-").replace(/[.;]$/, ""), A = net(a), B = net(b);
  if (A === B) return true;
  const mots = plat(b).split(/[^a-z]+/).filter((x) => x.length > 4); if (mots.length && !/\d/.test(b)) return mots.every((x) => plat(a).includes(x)) && !/\bnon\b|n'est pas/.test(plat(a));
  const val = (x: string) => { const u = /^(-?[\d.,/^()×√*+-]+)([a-zω°%²³μ/]*)$/i.exec(x); if (!u) return null; try { return { v: valeur(lire(u[1]!)), u: u[2]! }; } catch { return null; } }, x = val(A), y = val(B);
  return !!x && !!y && Number.isFinite(x.v) && (x.u === y.u || !x.u || !y.u) && Math.abs(x.v - y.v) <= Math.abs(y.v) * 0.006;
}
/** « Quel volume… » n'appelle pas une réponse en mol/L : l'unité trouvée doit être celle de la grandeur demandée. */
const DEMANDES: readonly (readonly [RegExp, RegExp])[] = [
  [/volume(?! molaire| massique)/, /^(m?L|cL|dL|m³|dm³|cm³|mm³|litres?)$/], [/masse(?! molaire| volumique| atomique)|mass\b(?! number)/, /^(g|kg|mg|t|tonnes?|u|µg)$/], [/concentration massique/, /^(g\/L|kg\/m³|mg\/L|g\/dm³)$/], [/aire|area|surface|superficie/, /^(m²|cm²|dm²|mm²|km²|ha|a)$/],
  [/temperature/, /^(°C|K)$/], [/resistance/, /^(k?Ω|MΩ|ohms?)$/], [/frequence|frequency/, /^(k|M|G)?Hz$/], [/longueur d'onde|wavelength/, /^(m|cm|nm|µm|mm|km)$/], [/duree|temps(?! de demi)/, /^(s|min|h|ms|j|jours?|days?|ans|years?|heures?|minutes?|hours?|mois|semaines?)$/],
];
const UNITE_FIN = /(?<=[\d⁰¹²³⁴⁵⁶⁷⁸⁹]\s)([a-zA-Zµ°Ω][a-zA-Zµ°Ω²³⁻¹\/().·]*)$/;
const accorde = (c: Corrige, q: string): boolean => {
  const u = UNITE_FIN.exec(c.reponse.split(" ; ")[0]!.trim())?.[1]; if (!u || /^(F|FCFA|cm|m|km)$/.test(u) && /co[uû]t|prix|depens|montant/.test(q)) return true;
  const m = /^(?:en deduire |deduire |hence |then )?(?:calcule[rz]?|determine[rz]?|trouve[rz]?|quel(?:le)?s?(?: est| sera)?|find|calculate|what(?: is)?|donne[rz]?)(?:,? en [a-z^0-9]+,?)? (?:la |le |l'|the |a )?([a-z' ]{4,34})/.exec(q); if (!m) return true;
  const d = DEMANDES.find(([re]) => new RegExp(`^(?:${re.source})`).test(m[1]!)); return !d || d[1].test(u);
};
function essayer(d: { texte: string; locale: Loc; matiere: Matiere; level: string }, enonce: string): Corrige | null {
  if (/(coupures|bissections?|bisections?|iterations)/i.test(d.texte)) return null;
  const s0 = sujet(d.texte, enonce, d.locale, d.matiere, d.level);
  const s = d.matiere === "MATH" ? serieDite(indices(s0)) : zNomme(s0);
  for (const f of SOLVEURS[d.matiere]) {
    try { const c = f(s); if (c && !/NaN|undefined|Infinity/.test(c.reponse + c.etapes.join("")) && accorde(c, s.pq)) return anglais(nettoie(unite(c, s.pq)), d.locale); } catch { /* expression hors de portée : on passe au suivant */ }
  }
  return null;
}
