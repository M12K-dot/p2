/** Écriture d'une molécule posée sur une grille, lue par le correcteur et par le plateau. */
export const VALENCE: Record<string, number> = { H: 1, C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1, I: 1, S: 2, P: 3, Na: 1 };
export type Mol = { atoms: { el: string; at: string }[]; bonds: { a: string; b: string; n: number }[] };
/** « C00,C10,O20|00101,10201 » : élément + colonne + ligne ; liaison = deux positions + ordre. */
export function parseMol(raw: string): Mol | null {
  const [a = "", b = ""] = raw.split("|");
  const atoms = a.split(",").filter(Boolean).map((t) => /^([A-Z][a-z]?)(\d\d)$/.exec(t)), bonds = b.split(",").filter(Boolean).map((t) => /^(\d\d)(\d\d)([1-3])$/.exec(t));
  if (atoms.some((m) => !m || !(m[1]! in VALENCE)) || bonds.some((m) => !m)) return null;
  const mol: Mol = { atoms: atoms.map((m) => ({ el: m![1]!, at: m![2]! })), bonds: bonds.map((m) => ({ a: m![1]!, b: m![2]!, n: Number(m![3]) })) };
  const at = new Set(mol.atoms.map((x) => x.at));
  if (at.size !== mol.atoms.length || mol.bonds.some((x) => x.a === x.b || !at.has(x.a) || !at.has(x.b))) return null;
  if (new Set(mol.bonds.map((x) => [x.a, x.b].sort().join())).size !== mol.bonds.length) return null;
  return mol;
}
