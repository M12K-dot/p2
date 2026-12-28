/** Classements : par colonie, général, alliances, établissements. À points égaux, le même rang. */
export type Ligne<T> = T & { rang: number };
export function classer<T>(l: readonly T[], points: (x: T) => number): Ligne<T>[] {
  const s = [...l].sort((a, b) => points(b) - points(a));
  return s.map((x) => ({ ...x, rang: 1 + s.filter((y) => points(y) > points(x)).length }));
}
/** Moyenne des membres : une petite équipe n'est pas battue d'avance. En dessous de `min` membres, rien n'est montré. */
export function parGroupe<K extends string | number>(l: readonly { groupe: K | null; points: number }[], min: number): Ligne<{ groupe: K; points: number; membres: number }>[] {
  const g = new Map<K, number[]>(); for (const x of l) if (x.groupe !== null) g.set(x.groupe, [...(g.get(x.groupe) ?? []), x.points]);
  return classer([...g].filter(([, p]) => p.length >= min).map(([groupe, p]) => ({ groupe, points: Math.round(p.reduce((a, b) => a + b, 0) / p.length), membres: p.length })), (x) => x.points);
}
