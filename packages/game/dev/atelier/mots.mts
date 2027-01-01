/** Un mot absent s'affiche en clair et se signale. */
const vrais: Record<string, string> = {};
export const MOTS: Record<string, string> = new Proxy(vrais, { get(t, k) { if (typeof k !== "string" || k === "toJSON") return undefined; if (t[k] === undefined) console.error(`MOT ABSENT : ${k}`); return t[k] ?? `«${k} {n}»`; } });
