export const MOTS: Record<string, string> = new Proxy({} as Record<string, string>, { get: (_t, k) => (typeof k === "string" && k !== "toJSON" ? k : undefined) });
