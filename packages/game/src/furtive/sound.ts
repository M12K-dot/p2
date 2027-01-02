import { N, Synthe } from "../trois-d/son";
import type { SoundName } from "./types";

/** Les bruits de La Classe Furtive : papier, encre, ressorts, vibraphone, dans l'écho d'un gymnase. */
export class FurtiveAudio extends Synthe<SoundName> {
  protected override lieu: [number, number] = [1.5, 0.22]; protected readonly pas = 60 / 104 / 2;
  protected joue(name: SoundName, t: number) {
    switch (name) {
      case "papier": this.hiss(t, 0.07, 3200, 0.8, 0.22); break;
      case "tir": this.tone(420, t, 0.09, "triangle", 0.16, 900); break;
      case "tache": this.hiss(t, 0.11, 700, 1.2, 0.4); this.tone(170, t, 0.08, "sine", 0.25, 70); break;
      case "touche": this.tone(300, t, 0.1, "square", 0.08, 180); break;
      case "rate": this.tone(190, t, 0.2, "sawtooth", 0.07, 110); break;
      case "brise": this.hiss(t, 0.35, 1500, 0.6, 0.45); this.tone(130, t, 0.3, "square", 0.12, 40); break;
      case "ressort": for (let i = 0; i < 6; i++) this.tone(260 + i * 90, t + i * 0.055, 0.07, "triangle", 0.16); break;
      case "alerte": this.tone(880, t, 0.12, "square", 0.09); this.tone(660, t + 0.14, 0.16, "square", 0.09); break;
      case "pas": this.hiss(t, 0.05, 260, 1.5, 0.5); break;
      case "tampon": this.tone(120, t, 0.12, "sine", 0.5, 50); this.hiss(t, 0.05, 1800, 0.7, 0.2); break;
      case "cloche": this.vibes([[N(84), 0, 0.9], [N(88), 0.02, 0.7, 0.12]]); break;
      case "balance": this.tone(210, t, 0.6, "triangle", 0.12, 160); this.tone(214, t + 0.2, 0.6, "triangle", 0.09, 240); break;
      case "indice": this.vibes([[N(79), 0, 0.3], [N(86), 0.09, 0.5]]); break;
      case "compte": this.tone(N(67), t, 0.12, "square", 0.1); break;
      case "elastique": for (let i = 0; i < 7; i++) this.tone(150 + i * 26, t + i * 0.045, 0.06, "sawtooth", 0.035, 170 + i * 30); this.hiss(t, 0.34, 900, 3, 0.07); break;
      case "verrou": this.tone(1250, t, 0.035, "square", 0.05); this.tone(1900, t + 0.035, 0.05, "square", 0.045); break;
      case "metal": this.metal(t); break;
      case "choc": this.coup(t); this.tone(520, t, 0.16, "triangle", 0.16, 190); break;
      case "explosion": this.explosion(t); break;
      case "lent": this.plonge(t); break;
      case "vapeur": this.hiss(t, 0.85, 5200, 0.5, 0.26, "highpass"); break;
      case "moteur": for (let i = 0; i < 9; i++) this.tone(70 + i * 7, t + i * 0.05, 0.07, "sawtooth", 0.06, 84 + i * 7); this.hiss(t, 0.5, 700, 2.5, 0.08); break;
      case "abri": this.hiss(t, 0.28, 480, 1, 0.4); this.tone(96, t + 0.24, 0.16, "sine", 0.55, 46); break;
      case "victoire": this.vibes([[N(67), 0, 0.3], [N(71), 0.12, 0.3], [N(74), 0.24, 0.3], [N(78), 0.36, 0.9], [N(83), 0.5, 1.2]]); break;
      case "defaite": this.vibes([[N(69), 0, 0.4], [N(68), 0.22, 0.4], [N(63), 0.46, 1.1]]); break;
    }
  }
  /** Contrebasse, balais et vibraphone : une boucle de huit mesures, lente et discrète. */
  protected musique(n: number, at: number) {
    const i = n % 64, t = at + (i % 2 ? this.pas * 0.18 : 0); if (i % 2 === 0) this.tone(N(BASSE[(i / 2) % 16]!), t, 0.34, "triangle", 0.7, undefined, this.band);
    this.hiss(t, i % 4 === 2 ? 0.11 : 0.045, 6200, 0.7, i % 4 === 2 ? 0.2 : 0.09, "highpass", this.band);
    const m = AIR[i]; if (m) { this.tone(N(m), t, 0.8, "sine", 0.4, undefined, this.band); this.tone(N(m) * 4, t, 0.2, "sine", 0.07, undefined, this.band); }
  }
}
const BASSE = [40, 43, 45, 46, 47, 46, 45, 43, 40, 43, 45, 47, 45, 43, 42, 38], AIR: Record<number, number> = { 6: 71, 7: 74, 10: 73, 14: 71, 22: 70, 23: 71, 28: 66, 38: 71, 39: 74, 42: 76, 46: 73, 54: 71, 60: 64 };
