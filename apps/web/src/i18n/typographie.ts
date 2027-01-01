/** Espaces du français : un signe double ne passe jamais seul à la ligne. Sans effet sur l'anglais, qui n'écrit pas d'espace avant. */
export const insecables = (s: string) => s.replace(/ (?=[:;!?»%])/g, "\u00a0").replace(/« /g, "«\u00a0");
/** Les mêmes textes, espaces compris, à toute profondeur ; les phrases à trous (fonctions) aussi. */
export const typographie = <T>(x: T): T =>
  (typeof x === "string" ? insecables(x) : typeof x === "function" ? (...a: unknown[]) => typographie((x as unknown as (...a: unknown[]) => unknown)(...a)) : Array.isArray(x) ? x.map(typographie) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typographie(v)])) : x) as T;
/** « de » devant un nom : « le défi d'Ombelia », « le défi de Zentaro ». */
export const de = (nom: string) => (/^[aeiouàâäéèêëîïôöûüœæ]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
