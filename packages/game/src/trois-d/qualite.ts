/** Trois niveaux d'image. Le premier est choisi d'après l'appareil, puis la fluidité mesurée fait descendre si besoin. */
export type Niveau = "haute" | "moyenne" | "legere";
export type Reglage = { niveau: Niveau; /** Densité de points au plus. */ dpr: number; lisse: number; ombre: number; halo: number; /** Échantillons du flou de mouvement ; 0 : aucun. */ flou: number; /** Flou propre aux objets qui bougent, en plus de la caméra. */ vitesse: boolean; reflet: number; fin: boolean; poussiere: number; eclats: number; /** Agents dessinés au plus, soi compris. */ agents: number };
export const REGLAGES: Record<Niveau, Reglage> = {
  haute: { niveau: "haute", dpr: 2, lisse: 4, ombre: 2048, halo: 5, flou: 12, vitesse: true, reflet: 0.5, fin: true, poussiere: 260, eclats: 1, agents: 8 },
  moyenne: { niveau: "moyenne", dpr: 1.5, lisse: 2, ombre: 1024, halo: 4, flou: 7, vitesse: true, reflet: 0.3, fin: true, poussiere: 120, eclats: 0.7, agents: 6 },
  legere: { niveau: "legere", dpr: 1, lisse: 0, ombre: 512, halo: 3, flou: 0, vitesse: false, reflet: 0, fin: false, poussiere: 40, eclats: 0.4, agents: 4 },
};
/** Premier choix : puce graphique, mémoire, cœurs, taille de l'écran. Prudent sur un appareil inconnu. */
export function devine(gpu: string, nav: { deviceMemory?: number; hardwareConcurrency?: number; connection?: { saveData?: boolean } }, petit: boolean): Niveau {
  const g = gpu.toLowerCase(), mem = nav.deviceMemory ?? 4, c = nav.hardwareConcurrency ?? 4;
  if (nav.connection?.saveData || /swiftshader|llvmpipe|software/.test(g) || mem <= 2) return "legere";
  const mali = /mali-([gt])(\d+)/.exec(g), adreno = /adreno[^\d]*(\d{3})/.exec(g);
  if (/mali-4|powervr|mali-t/.test(g) || (adreno && Number(adreno[1]) < 610) || (mali && mali[1] === "g" && /^(31|51|52)$/.test(mali[2]!))) return "legere";
  if (/apple gpu/.test(g) || (adreno && Number(adreno[1]) >= 730) || (mali && mali[1] === "g" && Number(mali[2]) >= 710)) return "haute";
  if (!petit && mem >= 8 && c >= 8 && !/intel/.test(g)) return "haute";
  return "moyenne";
}
/** Regarde passer les images : rend le niveau du dessous quand l'écran rame pour de bon. */
export class Vigie {
  private t: number[] = []; private repos = 0;
  constructor(private niveau: Niveau) {}
  /** `ms` : temps de l'image. Rend un nouveau niveau, ou null. */
  image(ms: number): Niveau | "repli" | null {
    if (ms > 400) return null; // onglet caché, téléphone verrouillé
    if (this.repos > 0) { this.repos -= ms; return null; }
    this.t.push(ms); if (this.t.length < 90) return null;
    const s = [...this.t].sort((a, b) => a - b), m = s[45]!; this.t = [];
    if (this.niveau === "legere") return m > 62 ? "repli" : null;
    if (m > 27) { this.niveau = m > 48 || this.niveau === "moyenne" ? "legere" : "moyenne"; this.repos = 2500; return this.niveau; }
    return null;
  }
}
