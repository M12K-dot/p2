/** Cinq coins de l'Atelier, trois modes chacun. Un mode ajouté ou fermé par l'admin reste visible : voir `coins`. */
const GROUPES = [["le-defi-de-creation", "le-panier-impose", "la-commande-impossible"], ["le-jury", "le-duel-de-production", "le-grand-duel-d-or"], ["la-production-sous-pression", "le-chef-d-equipe", "le-changement-de-consigne"], ["le-produit-mystere", "la-recette-secrete", "l-innovation"], ["le-marche-des-creations", "la-bataille-des-specialites", "le-championnat-des-createurs"]] as const;
export function coins<M extends { code: string }>(modes: readonly M[]): { no: number; modes: M[] }[] {
  const known = new Set<string>(GROUPES.flat()), out = GROUPES.map((g, no) => ({ no, modes: g.flatMap((c) => modes.filter((m) => m.code === c)) })), rest = modes.filter((m) => !known.has(m.code));
  if (rest.length) out[0]!.modes.push(...rest);
  return out.filter((g) => g.modes.length);
}
