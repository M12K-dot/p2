/** La ville de La Civilisation ultime, hors partie : ses quartiers, leurs étages, sa saison. Lu aussi par la page. */
/** champs, ateliers, école, maisons, hôpital, observatoire */
export const QUARTIERS = 6, CITE_MAX = 5;
/** Travail total à atteindre pour chaque étage. */
const STEPS = [6, 18, 42, 84, 150] as const;
/** Ce que la saison garde : seulement des sommes, donc deux parties finies en même temps s'ajoutent sans se gêner. */
export type Cite = { work: number[]; games: number };
export const etage = (work: number, pace = 1): number => STEPS.filter((x) => work >= x * pace - 0.001).length;
/** Un quartier : son étage, et où en est le suivant. */
export const chantierDe = (work: number, pace = 1) => { const level = etage(work, pace); return { level, from: level ? STEPS[level - 1]! * pace : 0, to: level < CITE_MAX ? STEPS[level]! * pace : null }; };
/** Une saison : quatre semaines. `left` : combien il en reste, celle-ci comprise. */
export const saisonDe = (week: number) => ({ season: Math.floor(week / 4), left: 4 - (week % 4) });
