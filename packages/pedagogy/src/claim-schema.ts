/** Contrôle des affirmations à juger (voir claims.ts), réservé au serveur. */
import { z } from "zod";
import type { Claim } from "./claims";

const poly = z.array(z.int()).min(1).max(5);
export const ClaimSchema: z.ZodType<Claim> = z.discriminatedUnion("kind", [
  /** Pour tout entier x : l(x) rel r(x). Coefficients c0, c1, c2… */
  z.object({ kind: z.literal("poly"), l: poly, r: poly, rel: z.enum(["=", "<", "≤", ">", "≥"]) }),
  /** Si n est divisible par chacun de ces nombres, alors il l'est par `then`. */
  z.object({ kind: z.literal("div"), by: z.array(z.int().min(2)).min(1).max(3), then: z.int().min(2) }),
  /** Pour tout entier naturel n, ce polynôme est un multiple de `by`. */
  z.object({ kind: z.literal("multiple"), p: poly, by: z.int().min(2) }),
  /** Pour tout entier naturel n, ce polynôme est un nombre premier. */
  z.object({ kind: z.literal("prime"), p: poly }),
  /** Deux nombres a et b, une « règle » célèbre. */
  z.object({ kind: z.literal("pair"), rule: z.enum(["sqrt-sum", "square-sum", "abs-sum", "square-order", "inverse-order", "square-product", "abs-product"]) }),
]);
