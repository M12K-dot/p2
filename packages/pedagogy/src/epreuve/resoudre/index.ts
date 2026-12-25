import { type Corrige, nettoie, sujet } from "../extraire";
import type { Loc } from "../../arcade";
import type { Matiere } from "../programmes";
import { ALGEBRE } from "./algebre";
import { ANALYSE } from "./analyse";
import { DIVERS, UNITES_S as UNITES } from "./divers";
import { GEOMETRIE } from "./geometrie";
import { CHIMIE, NUCLEAIRE } from "./chimie";
import { PHYSIQUE } from "./physique";

export type { Corrige };
const SOLVEURS = { MATH: [...DIVERS, ...GEOMETRIE, ...ANALYSE, ...ALGEBRE], PHYSICS: [...NUCLEAIRE, ...PHYSIQUE, ...UNITES], CHEMISTRY: [...CHIMIE], PCT: [...CHIMIE, ...PHYSIQUE, ...UNITES] };

/** En anglais : point décimal, virgule entre deux valeurs. */
const anglais = (c: Corrige, l: Loc): Corrige => {
  const t = (x: string) => (l === "en" ? x.replace(/(\d),(?=\d)/g, "$1.").replace(/ ; /g, ", ") : x);
  return { ...c, reponse: t(c.reponse), etapes: c.etapes.map(t) };
};

/** Corrigé calculé avec les données de l'épreuve, ou null : on n'invente jamais une réponse. */
export function resoudre(d: { texte: string; enonce: string; /** Questions précédentes du même exercice. */ avant?: string; /** Résultats déjà trouvés dans l'exercice. */ resultats?: string; locale: Loc; matiere: Matiere; level: string }): Corrige | null {
  const direct = essayer(d, d.enonce);
  // Une donnée peut avoir été posée dans une question précédente (« Construire le triangle IJK rectangle en I… »).
  return direct ?? (d.avant ? essayer(d, `${d.enonce}\n${d.avant}`) : null) ?? (d.resultats ? essayer(d, `${d.enonce}\n${d.avant ?? ""}\n${d.resultats}`) : null);
}
function essayer(d: { texte: string; locale: Loc; matiere: Matiere; level: string }, enonce: string): Corrige | null {
  if (/(coupures|bissections?|bisections?|iterations)/i.test(d.texte)) return null;
  const s = sujet(d.texte, enonce, d.locale, d.matiere, d.level);
  for (const f of SOLVEURS[d.matiere]) {
    try { const c = f(s); if (c && !/NaN|undefined|Infinity/.test(c.reponse + c.etapes.join(""))) return anglais(nettoie(c), d.locale); } catch { /* expression hors de portée : on passe au suivant */ }
  }
  return null;
}
