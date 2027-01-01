/** Alliances et accords : des propositions toutes prêtes, que l'autre accepte ou refuse. */
/** Le strict nécessaire : la partie rapide compte des sièges, la campagne des identifiants. */
export type Groupe<J> = { membres: J[] };
export type Alliance = { id: number; membres: number[]; /** Manche ou jour de création. */ depuis: number };
export type Offre = { de: number; a: number; /** Expire après cette manche. */ jusqua: number };
export const allianceDe = <J, A extends Groupe<J>>(all: readonly A[], i: J): A | null => all.find((a) => a.membres.includes(i)) ?? null;
export const allies = <J>(all: readonly Groupe<J>[], a: J, b: J): boolean => a !== b && !!allianceDe(all, a)?.membres.includes(b);
export type Refus = "soi-meme" | "alliance-existante" | "alliance-pleine" | "offre-absente" | "sans-alliance" | "deux-alliances";
/** `a` peut-il inviter `b` ? */
export function peutInviter<J>(all: readonly Groupe<J>[], a: J, b: J, max: number): Refus | null {
  if (a === b) return "soi-meme"; if (allies(all, a, b)) return "alliance-existante";
  const mine = allianceDe(all, a), his = allianceDe(all, b);
  if (mine && his) return "deux-alliances";
  return ((mine ?? his)?.membres.length ?? 1) + 1 > max ? "alliance-pleine" : null;
}
/** Conclut un accord : une nouvelle alliance, ou une place dans celle de l'un des deux. */
export function conclure(all: readonly Alliance[], a: number, b: number, quand: number, max: number): Alliance[] | Refus {
  const no = peutInviter(all, a, b, max); if (no) return no;
  const mine = allianceDe(all, a), his = allianceDe(all, b), home = mine ?? his;
  if (home) return all.map((x) => (x === home ? { ...x, membres: [...x.membres, mine ? b : a] } : x));
  return [...all, { id: 1 + Math.max(0, ...all.map((x) => x.id)), membres: [a, b], depuis: quand }];
}
/** Quitter : une alliance d'une seule personne disparaît. */
export function rompre(all: readonly Alliance[], i: number): Alliance[] | Refus {
  if (!allianceDe(all, i)) return "sans-alliance";
  return all.map((a) => ({ ...a, membres: a.membres.filter((x) => x !== i) })).filter((a) => a.membres.length > 1);
}
/** Ce que chaque allié reçoit quand l'un d'eux gagne : un supplément, jamais pris au gagnant. */
export const partage = (gagne: number, pourcent: number, membres: number) => (membres < 2 || gagne <= 0 ? 0 : Math.round((gagne * pourcent) / 100 / (membres - 1)));
