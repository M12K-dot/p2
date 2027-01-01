/** Espaces du français : un signe double ne passe jamais seul à la ligne. Et « de Les Veilleurs » se dit « des Veilleurs ». Sans effet sur l'anglais. */
export const insecables = (s: string) => s.replace(/ (?=[:;!?»%])/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(^|\s)de Les /g, "$1des ").replace(/(^|\s)à Les /g, "$1aux ");
/** Les mêmes textes, espaces compris, à toute profondeur ; les phrases à trous (fonctions) aussi. */
export const typographie = <T>(x: T): T =>
  (typeof x === "string" ? insecables(x) : typeof x === "function" ? (...a: unknown[]) => typographie((x as unknown as (...a: unknown[]) => unknown)(...a)) : Array.isArray(x) ? x.map(typographie) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typographie(v)])) : x) as T;
/** « de » devant un nom : « le défi d'Ombelia », « le défi de Zentaro ». */
export const de = (nom: string) => (/^[aeiouàâäéèêëîïôöûüœæ]/i.test(nom) ? `d'${nom}` : `de ${nom}`);
