/**
 * Un montage électrique calculé pour de vrai (loi des nœuds), diodes comprises.
 * Sert au correcteur et au navigateur, où les lampes s'allument pendant qu'on
 * branche : aucune réponse attendue ici, seulement de la physique.
 */
export type CompKind = "pile" | "lampe" | "res" | "amp" | "volt" | "inter" | "ouvert" | "diode" | "diodeR" | "fil" | "moteur";
export type Placed = { slot: { id: string; a: string; b: string }; comp: { kind: CompKind; value: number } };
const R_OF: Record<CompKind, (v: number) => number> = { pile: () => 0, lampe: (v) => v || 10, res: (v) => v, moteur: (v) => v || 10, amp: () => 1e-6, volt: () => 1e9, inter: () => 1e-6, ouvert: () => 1e12, diode: () => 1e-6, diodeR: () => 1e-6, fil: () => 1e-6 };
/** Résout le montage, diodes comprises : une diode ne laisse passer que dans son sens (a → b, ou b → a pour « diodeR »). */
export function solveCircuit(ps: readonly Placed[]): Map<string, { u: number; i: number }> | null {
  const blocked = new Set<string>();
  for (let turn = 0; ; turn++) {
    const x = solveLinear(ps.map((p) => (blocked.has(p.slot.id) ? { ...p, comp: { ...p.comp, kind: "ouvert" as const } } : p)));
    if (!x || turn > 6) return x;
    const back = ps.filter((p) => !blocked.has(p.slot.id) && ((p.comp.kind === "diode" && x.get(p.slot.id)!.i < -1e-6) || (p.comp.kind === "diodeR" && x.get(p.slot.id)!.i > 1e-6)));
    if (!back.length) return x;
    for (const p of back) blocked.add(p.slot.id);
  }
}
/** Loi des nœuds, en flottants : tensions et courants de chaque dipôle posé (convention récepteur, de a vers b). */
function solveLinear(ps: readonly Placed[]): Map<string, { u: number; i: number }> | null {
  const names = [...new Set(ps.flatMap((p) => [p.slot.a, p.slot.b]))], ix = new Map(names.map((n, i) => [n, i])), n = names.length, piles = ps.filter((p) => p.comp.kind === "pile"), N = n + piles.length;
  const M = Array.from({ length: N }, () => new Array<number>(N + 1).fill(0));
  for (let i = 0; i < n; i++) M[i]![i]! += 1e-13; // fixe le potentiel d'un morceau isolé
  for (const p of ps) { if (p.comp.kind === "pile") continue; const g = 1 / R_OF[p.comp.kind](p.comp.value), a = ix.get(p.slot.a)!, b = ix.get(p.slot.b)!; M[a]![a]! += g; M[b]![b]! += g; M[a]![b]! -= g; M[b]![a]! -= g; }
  // la borne + du générateur est du côté b ; petite résistance interne pour qu'un court-circuit reste calculable
  piles.forEach((p, k) => { const a = ix.get(p.slot.a)!, b = ix.get(p.slot.b)!, r = n + k; M[r]![b] = 1; M[r]![a] = -1; M[r]![r] = 1e-9; M[r]![N] = p.comp.value; M[b]![r]! -= 1; M[a]![r]! += 1; });
  M[0]!.fill(0); M[0]![0] = 1;
  for (let c = 0; c < N; c++) {
    let best = c; for (let r = c + 1; r < N; r++) if (Math.abs(M[r]![c]!) > Math.abs(M[best]![c]!)) best = r;
    if (Math.abs(M[best]![c]!) < 1e-18) return null;
    [M[c], M[best]] = [M[best]!, M[c]!];
    for (let r = 0; r < N; r++) { if (r === c) continue; const f = M[r]![c]! / M[c]![c]!; if (f) for (let k = c; k <= N; k++) M[r]![k]! -= f * M[c]![k]!; }
  }
  const x = M.map((row, i) => row[N]! / row[i]!), out = new Map<string, { u: number; i: number }>();
  for (const p of ps) { const u = x[ix.get(p.slot.a)!]! - x[ix.get(p.slot.b)!]!, k = piles.indexOf(p); out.set(p.slot.id, { u, i: k >= 0 ? x[n + k]! : u / R_OF[p.comp.kind](p.comp.value) }); }
  return out;
}

/** Portes logiques. */
export const GATES = { AND: (a: boolean, b: boolean) => a && b, OR: (a: boolean, b: boolean) => a || b, NOT: (a: boolean, _b: boolean) => !a, NAND: (a: boolean, b: boolean) => !(a && b), NOR: (a: boolean, b: boolean) => !(a || b), XOR: (a: boolean, b: boolean) => a !== b } as const;
export type Gate = keyof typeof GATES;
