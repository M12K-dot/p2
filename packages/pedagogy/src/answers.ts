/**
 * Interprétation des réponses « en français » : ensembles de solutions,
 * coefficients, nombres. Tolérant sur la forme, strict sur le fond.
 */
import { MathError, type Real } from "./numbers";
import { evalNumber, normalizeInput } from "./expr";

const EMPTY_RE = /∅|\bvide\b|aucune?\b|pas de (solution|racine)|\bnone\b|^\{\s*\}$|^s\s*=\s*\{\s*\}$|^s\s*=\s*0̸/i;

/** Lit « S = {−1 ; 2} », « x = 2 ou x = 3 », « 2;3 », « ∅ », « aucune solution »… */
export function parseRootSet(raw: string): Real[] {
  let s = normalizeInput(raw).toLowerCase();
  if (!s) throw new MathError("EMPTY", "Réponse vide");
  if (EMPTY_RE.test(s)) return [];
  s = s.replace(/^s\s*=\s*/, "").replace(/^\{|\}$/g, "").trim();
  if (!s) return [];
  let parts: string[];
  if (/[;|]/.test(s)) parts = s.split(/[;|]/);
  else if (/\bou\b|\bet\b/.test(s)) parts = s.split(/\bou\b|\bet\b/);
  else if (/,\s/.test(s)) parts = s.split(/,\s+/);
  else parts = [s];
  const values: Real[] = [];
  for (const p0 of parts) {
    const p = p0.trim().replace(/^x\s*[₀₁₂0-2]?\s*=\s*/, "").trim();
    if (!p) continue;
    if (/x/.test(p)) throw new MathError("SYNTAX", "Écris seulement les valeurs des solutions, par exemple : 2 ; −3/4");
    values.push(evalNumber(p));
  }
  if (values.length === 0) throw new MathError("EMPTY", "Réponse vide");
  if (values.length > 4) throw new MathError("SYNTAX", "Trop de valeurs pour une équation du second degré");
  return values;
}

/** Lit une valeur seule, en acceptant « x = … » ou « Δ = … » devant. */
export function parseSingle(raw: string): Real {
  const s = normalizeInput(raw).replace(/^(x\s*[₀₁₂0-2]?|Δ|delta|d|n)\s*=\s*/i, "");
  return evalNumber(s);
}
