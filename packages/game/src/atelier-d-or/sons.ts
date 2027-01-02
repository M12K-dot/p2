import type { AtelierSound } from "./types";

/** Les bruits de l'Atelier, fabriqués sur place : clochettes de métal, verre, feu, et un kalimba pour la musique. Rien à télécharger. */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class AtelierAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private lit!: GainNode; private souffle!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private pas = 0; private suite = 0; private montee = 0; private vu = 0;
  constructor(public effets: boolean, public musique: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effets && !this.musique) return;
    if (!this.ctx) {
      const K = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!K) return;
      const c = (this.ctx = new K()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.lit = c.createGain(); this.lit.gain.value = 0.16; this.lit.connect(c.destination);
      this.souffle = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.musique) this.start(); else this.stop();
  }
  set(effets: boolean, musique: boolean) { this.effets = effets; this.musique = musique; if (musique || effets) this.wake(); if (!musique) this.stop(); }
  private ton(f: number, t: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(v).connect(bus); o.start(t); o.stop(t + len + 0.05); }
  private bruit(t: number, len: number, f: number, q: number, g: number, type: BiquadFilterType = "bandpass") { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.souffle; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(v).connect(this.out); s.start(t, (f * 7) % 0.6); s.stop(t + len + 0.02); }
  /** Une lame de métal frappée : le fondamental et deux partiels qui ne tombent pas juste. */
  private lame(n: number, t: number, g = 0.2, len = 1.3) { const f = N(n); this.ton(f, t, len, "sine", g); this.ton(f * 2.756, t, len * 0.5, "sine", g * 0.32); this.ton(f * 5.404, t, len * 0.22, "sine", g * 0.14); }
  private kalimba(n: number, t: number, g = 0.3) { const f = N(n); this.ton(f, t, 1.1, "triangle", g, undefined, this.lit); this.ton(f * 3.01, t, 0.16, "sine", g * 0.3, undefined, this.lit); }
  play(k: AtelierSound) {
    if (!this.effets) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (k) {
      case "pose": this.ton(300, t, 0.05, "sine", 0.22, 190); this.bruit(t, 0.03, 1900, 2, 0.14); break;
      // des réussites rapprochées montent la gamme
      case "sonne": this.montee = t - this.vu < 0.7 ? Math.min(7, this.montee + 1) : 0; this.vu = t; this.lame([76, 79, 81, 84, 86, 88, 91, 93][this.montee]!, t, 0.17); break;
      case "soude": this.bruit(t, 0.22, 5200, 0.8, 0.2); this.lame(83, t + 0.1, 0.1, 0.7); break;
      case "rate": this.ton(210, t, 0.16, "triangle", 0.18, 150); this.ton(160, t + 0.13, 0.22, "triangle", 0.15, 118); break;
      case "frappe": this.ton(150, t, 0.13, "sine", 0.5, 62); this.bruit(t, 0.06, 2600, 1.2, 0.3); this.lame(64, t, 0.12, 0.8); break;
      case "papier": for (let i = 0; i < 9; i++) this.bruit(t + i * 0.021, 0.035, 2400 + i * 190, 1.2, 0.1); break;
      case "verre": this.lame(95, t, 0.1, 0.5); this.lame(90, t + 0.06, 0.08, 0.5); break;
      case "casse": for (let i = 0; i < 6; i++) this.lame(88 + ((i * 5) % 11), t + i * 0.035, 0.07, 0.35); this.bruit(t, 0.16, 4200, 0.7, 0.24); break;
      case "rideau": this.bruit(t, 0.5, 620, 0.6, 0.3); this.bruit(t + 0.12, 0.4, 1200, 0.6, 0.14); break;
      case "feu": for (let i = 0; i < 7; i++) this.bruit(t + i * 0.07, 0.06, 500 + ((i * 410) % 1300), 1.4, 0.24); break;
      case "goutte": this.ton(620, t, 0.09, "sine", 0.24, 1250); this.ton(780, t + 0.12, 0.08, "sine", 0.14, 1500); break;
      case "foule": for (let i = 0; i < 12; i++) this.bruit(t + i * 0.05 + (i % 3) * 0.012, 0.045, 1300 + ((i * 530) % 1500), 1.6, 0.17); break;
      case "tourne": for (let i = 0; i < 6; i++) this.ton(700 - i * 50, t + i * 0.05, 0.03, "square", 0.06); break;
      case "compte": this.ton(N(69), t, 0.16, "triangle", 0.16); break;
      case "or": for (const [i, n] of [79, 83, 86, 91].entries()) this.lame(n, t + i * 0.07, 0.14, 1.5); break;
      case "gagne": for (const [i, n] of [67, 71, 74, 79, 83, 86, 91].entries()) this.lame(n, t + i * 0.1, 0.16, 1.8); this.ton(N(43), t, 1.6, "triangle", 0.2); break;
      case "perdu": for (const [i, n] of [74, 71, 67, 62].entries()) this.lame(n, t + i * 0.2, 0.12, 1.2); break;
    }
  }
  /** Un kalimba qui tourne sur cinq notes, avec des silences : on peut réfléchir par-dessus. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.suite = c.currentTime + 0.2; this.pas = 0; const beat = 60 / 92 / 2, basse = [43, 43, 48, 50], tune = [67, 0, 71, 74, 0, 79, 0, 74, 0, 71, 0, 67, 69, 0, 62, 0, 64, 0, 67, 71, 0, 76, 0, 0, 74, 0, 71, 69, 0, 67, 0, 0];
    const pose = () => { while (this.ctx && this.suite < this.ctx.currentTime + 0.6) { const n = tune[this.pas % tune.length]!; if (n) this.kalimba(n, this.suite, 0.3); if (this.pas % 8 === 0) this.ton(N(basse[Math.floor(this.pas / 8) % 4]!), this.suite, 1.5, "sine", 0.5, undefined, this.lit); this.pas++; this.suite += beat; } }; pose(); this.timer = setInterval(pose, 200);
  }
  private stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }
  /** La page se cache : tout se tait. */
  pause() { this.stop(); void this.ctx?.suspend(); }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
