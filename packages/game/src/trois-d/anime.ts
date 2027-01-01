/** Petit chef d'orchestre : des mouvements qu'on attend, un temps qu'on peut ralentir, et des ressorts. */
export const doux = (t: number) => t * t * (3 - 2 * t), sort = (t: number) => 1 - (1 - t) ** 3, entre = (t: number) => t ** 3, elan = (t: number) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }, droit = (t: number) => t;
type Mouv = { t: number; ms: number; f: (k: number) => void; e: (t: number) => number; fin: () => void; reel: boolean };
export class Anime {
  private l: Mouv[] = []; /** Vitesse du temps de la scène : 0,2 au ralenti. */ allure = 1; private cible = 1;
  constructor(private reduit: boolean) {}
  /** Joue `f` de 0 à 1. `reel` : insensible au ralenti. */
  joue(ms: number, f: (k: number) => void, e: (t: number) => number = doux, reel = false): Promise<void> { if (this.reduit) ms = Math.min(ms, 1); return new Promise((fin) => { f(e(0)); this.l.push({ t: 0, ms, f, e, fin, reel }); }); }
  attend(ms: number, reel = false) { return this.joue(this.reduit ? Math.min(ms, 60) : ms, () => {}, droit, reel); }
  /** Ralentit le temps, puis le relâche. */
  ralentit(k: number, ms: number) { if (this.reduit) return; this.cible = k; void this.joue(ms, () => {}, droit, true).then(() => { this.cible = 1; }); }
  /** Rend le temps de la scène écoulé. */
  avance(dt: number): number { this.allure += (this.cible - this.allure) * (1 - Math.exp(-dt * (this.cible < this.allure ? 30 : 7))); const s = dt * this.allure; for (const m of [...this.l]) { m.t += (m.reel ? dt : s) * 1000; const k = Math.min(1, m.t / m.ms); m.f(m.e(k)); if (k >= 1) { this.l.splice(this.l.indexOf(m), 1); m.fin(); } } return s; }
  /** Termine tout d'un coup : la partie n'attend jamais l'image. */
  finit() { const l = this.l; this.l = []; for (const m of l) { m.f(m.e(1)); m.fin(); } this.cible = this.allure = 1; }
}
/** Ressort amorti à une dimension. */
export class Ressort { v = 0; constructor(public x = 0, private k = 160, private a = 11) {} avance(dt: number, vers = 0) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-(this.x - vers) * this.k - this.v * this.a) * h; this.x += this.v * h; } return this.x; } }
