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
import { LYCEE } from "./maths-lycee";
import { CHIMIE, NUCLEAIRE } from "./chimie";
import { PHYSIQUE } from "./physique";

export type { Corrige };
const SOLVEURS = { MATH: [...MATHS_SUITE, ...LYCEE, ...COLLEGE, ...MATHS_PLUS, ...DIVERS, ...GEOMETRIE, ...ANALYSE, ...ALGEBRE], PHYSICS: [...PHYSIQUE_SUITE, ...NUCLEAIRE, ...PHYSIQUE_PLUS, ...PHYSIQUE, ...UNITES], CHEMISTRY: [...CHIMIE_SUITE, ...CHIMIE_PLUS, ...CHIMIE], PCT: [...CHIMIE_SUITE, ...PHYSIQUE_SUITE, ...CHIMIE_PLUS, ...CHIMIE, ...PHYSIQUE_PLUS, ...PHYSIQUE, ...UNITES, ...PCT_MATHS] };

/** En anglais : point décimal, virgule entre deux valeurs. */
const anglais = (c: Corrige, l: Loc): Corrige => {
  const t = (x: string) => (l === "en" ? x.replace(/(\d),(?=\d)/g, "$1.").replace(/ ; /g, ", ") : x);
  return { ...c, reponse: t(c.reponse), etapes: c.etapes.map(t) };
};

/** Corrigé calculé avec les données de l'épreuve, ou null : on n'invente jamais une réponse. */
export function resoudre(d: { texte: string; enonce: string; /** Questions précédentes du même exercice. */ avant?: string; /** Résultats déjà trouvés dans l'exercice. */ resultats?: string; locale: Loc; matiere: Matiere; level: string }): Corrige | null {
  const m = /^([\s\S]+?)\n(\(?[aAi][).]\s[\s\S]+)$/.exec(d.texte);
  if (m) {
    const tige = m[1]!.replace(/\s*[:=]?\s*$/, ""), ex = /^(?:le nombre|l'expression|le resultat de|la valeur de|the value of|le produit|la somme)\s+(.+?)\s+(?:est|vaut|is|s'ecrit)\b/i.exec(tige.replace(/é/g, "e")), c = resoudre({ ...d, texte: ex ? `Calculer : ${ex[1]}` : tige }), o = m[2]!.split("\n").map((l) => /^\(?(\w{1,3})[).]\s*(.*)$/.exec(l)).filter((x) => !!x);
    if (!c) return null;
    const juste = o.filter((x) => memeValeur(c.reponse, x[2]!));
    return juste.length === 1 ? { ...c, reponse: `${juste[0]![1]}) ${juste[0]![2]}` } : null;
  }
  const direct = essayer(d, d.enonce);
  // Une donnée peut avoir été posée dans une question précédente (« Construire le triangle IJK rectangle en I… »).
  return direct ?? (d.avant ? essayer(d, `${d.enonce}\n${d.avant}`) : null) ?? (d.resultats ? essayer(d, `${d.enonce}\n${d.avant ?? ""}\n${d.resultats}`) : null);
}
/** La réponse calculée et une réponse proposée désignent-elles la même chose ? */
function memeValeur(a: string, b: string): boolean {
  const net = (x: string) => canon(x).toLowerCase().replace(/^.*?(?:=|→|≈)\s*/, "").replace(/\s+/g, "").replace(/−/g, "-").replace(/[.;]$/, ""), A = net(a), B = net(b);
  if (A === B) return true;
  const mots = plat(b).split(/[^a-z]+/).filter((x) => x.length > 4); if (mots.length && !/\d/.test(b)) return mots.every((x) => plat(a).includes(x)) && !/\bnon\b|n'est pas/.test(plat(a));
  const val = (x: string) => { const u = /^(-?[\d.,/^()×√*+-]+)([a-zω°%²³μ/]*)$/i.exec(x); if (!u) return null; try { return { v: valeur(lire(u[1]!)), u: u[2]! }; } catch { return null; } }, x = val(A), y = val(B);
  return !!x && !!y && Number.isFinite(x.v) && (x.u === y.u || !x.u || !y.u) && Math.abs(x.v - y.v) <= Math.abs(y.v) * 0.006;
}
function essayer(d: { texte: string; locale: Loc; matiere: Matiere; level: string }, enonce: string): Corrige | null {
  if (/(coupures|bissections?|bisections?|iterations)/i.test(d.texte)) return null;
  const s0 = sujet(d.texte, enonce, d.locale, d.matiere, d.level);
  const s = d.matiere === "MATH" ? serieDite(s0) : zNomme(s0);
  for (const f of SOLVEURS[d.matiere]) {
    try { const c = f(s); if (c && !/NaN|undefined|Infinity/.test(c.reponse + c.etapes.join(""))) return anglais(nettoie(c), d.locale); } catch { /* expression hors de portée : on passe au suivant */ }
  }
  return null;
}
