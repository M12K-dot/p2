import { Fragment } from "react";

/**
 * Texte d'un énoncé avec ses exposants : « 3^8 » et « e^(4x + 2) » s'affichent
 * en exposant. Tout le reste est du texte ordinaire, jamais du HTML.
 */
const POWER = /\^(\([^()]*\)|[−-]?[\p{L}\d]+|\?)/gu;

export function MathText({ children }: { children: string }) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of children.matchAll(POWER)) {
    const raw = m[1]!;
    out.push(<Fragment key={at}>{children.slice(at, m.index)}<sup className="text-[0.72em] leading-none">{raw.startsWith("(") ? raw.slice(1, -1) : raw}</sup></Fragment>);
    at = m.index + m[0].length;
  }
  if (!out.length) return <>{children}</>;
  return <>{out}{children.slice(at)}</>;
}
