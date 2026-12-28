import type { Draft } from "./notes";

/** Notes gardées d'une manche à l'autre, tant qu'elles parlent de la même affaire. */
export type Memo = { k: string; v: unknown };
/** Ce qui part au serveur : le choix, sans les notes. */
export function outgoing(d: Draft): Draft { if (!d) return d; const { who: _who, step: _step, memo, hand, ...rest } = d; return hand ? { solve: (memo as Memo).v } : rest; }
