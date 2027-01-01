/** Espaces du français : un signe double ne passe jamais seul à la ligne. Sans effet sur l'anglais, qui n'écrit pas d'espace avant. */
export const insecables = (s: string) => s.replace(/ (?=[:;!?»%])/g, "\u00a0").replace(/« /g, "«\u00a0");
/** Les mêmes textes, espaces compris, à toute profondeur. */
export const typographie = <T>(x: T): T =>
  (typeof x === "string" ? insecables(x) : Array.isArray(x) ? x.map(typographie) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typographie(v)])) : x) as T;
