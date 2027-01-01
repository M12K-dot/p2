import type { SoundName } from "./types";

/**
 * Les bruits de L'Académie, fabriqués sur place : lamelles, calebasses, pluie, souffle grave.
 * Aucun fichier à télécharger. Bruits et musique se coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class SceauxAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private band!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.band = c.createGain(); this.band.gain.value = 0.15; this.band.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { p = 0.96 * p + 0.04 * (Math.random() * 2 - 1); d[i] = p * 6; }
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private ton(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out, up = 0.006) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + up); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  private bruit(at: number, len: number, f: number, q: number, g: number, bus: AudioNode = this.out, to?: number) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = "bandpass"; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + len); b.Q.value = q; v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + len * 0.2); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(bus); s.start(at, (f * 7) % 1.2); s.stop(at + len + 0.02); }
  /** Une lamelle de sanza : la note, son octave et demie, un petit grésillement. */
  private lame(n: number, at: number, g = 0.24, len = 0.9, bus: AudioNode = this.out) { const f = N(n); this.ton(f, at, len, "sine", g, undefined, bus); this.ton(f * 2.98, at, len * 0.35, "sine", g * 0.24, undefined, bus); this.ton(f * 1.004, at, len * 0.6, "triangle", g * 0.14, undefined, bus); }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "geste": this.lame(76, t, 0.1, 0.25); break;
      case "pose": this.bruit(t, 0.22, 500, 2, 0.35, this.out, 2200); this.lame(69, t + 0.02, 0.1, 0.3); break;
      case "frappe": this.ton(180, t, 0.18, "sine", 0.4, 60); this.bruit(t, 0.12, 900, 1, 0.35); break;
      case "forte": this.ton(150, t, 0.42, "sine", 0.6, 38); this.bruit(t, 0.3, 700, 0.8, 0.5); this.lame(81, t + 0.03, 0.18); this.lame(88, t + 0.08, 0.14); break;
      case "rate": this.ton(230, t, 0.26, "triangle", 0.16, 120); this.bruit(t, 0.14, 300, 2, 0.3); break;
      case "lit": this.lame(72, t, 0.16); this.lame(79, t + 0.1, 0.16); this.lame(84, t + 0.2, 0.14); break;
      case "assaut": this.ton(70, t, 0.6, "sawtooth", 0.16, 34); this.bruit(t, 0.5, 180, 0.9, 0.7); break;
      case "apaise": [64, 69, 73, 76, 81].forEach((n, i) => this.lame(n, t + i * 0.08, 0.2, 1.3)); this.bruit(t, 0.9, 1400, 0.7, 0.16, this.out, 5000); break;
      case "domaine": this.ton(55, t, 1.6, "sawtooth", 0.14, 110, this.out, 0.5); this.bruit(t, 1.2, 200, 0.8, 0.5, this.out, 3200); this.lame(57, t + 0.9, 0.3, 1.6); this.lame(64, t + 0.95, 0.24, 1.6); break;
      case "brise": for (let i = 0; i < 6; i++) this.ton(1400 + ((i * 531) % 1500), t + i * 0.03, 0.16, "triangle", 0.1, 700); this.bruit(t, 0.3, 2600, 0.6, 0.3); break;
      case "alerte": this.lame(61, t, 0.26, 0.5); this.lame(60, t + 0.16, 0.26, 0.7); break;
      case "gong": this.ton(98, t, 1.8, "sine", 0.4, 92); this.ton(147, t, 1.4, "sine", 0.16, 140); this.ton(233, t, 0.9, "sine", 0.08); break;
      case "eclair": this.bruit(t, 0.07, 4200, 0.5, 0.6); this.ton(60, t + 0.05, 0.9, "sine", 0.7, 30); this.bruit(t + 0.05, 0.8, 140, 0.7, 0.8); break;
      case "indice": this.lame(79, t, 0.18); this.lame(86, t + 0.09, 0.18); break;
      case "compte": this.lame(64, t, 0.26, 0.4); break;
      case "victoire": [57, 64, 69, 73, 76, 81, 85].forEach((n, i) => this.lame(n, t + i * 0.11, 0.26, 1.6)); this.ton(110, t + 0.6, 1.6, "sine", 0.2); break;
      case "defaite": [69, 68, 64, 57].forEach((n, i) => this.lame(n, t + i * 0.24, 0.2, 1.4)); break;
    }
  }
  /** Sanza, calebasse et pluie : une boucle en 12/8, lente, qui laisse réfléchir. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0;
    const grave = [45, 0, 0, 52, 0, 0, 50, 0, 0, 52, 0, 0, 41, 0, 0, 48, 0, 0, 43, 0, 0, 50, 0, 0], chant = [69, 0, 72, 0, 76, 0, 74, 0, 72, 69, 0, 0, 0, 65, 0, 69, 0, 72, 71, 0, 67, 0, 62, 0], temps = 60 / 66 / 3;
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.3) {
        const i = this.step % 24, tour = Math.floor(this.step / 24), t = this.next + (i % 3 === 2 ? 0.012 : 0);
        if (grave[i]) this.lame(grave[i]!, t, 0.62, 1.4, this.band); const n = chant[(i + (tour % 4 === 3 ? 6 : 0)) % 24]; if (n && (tour % 2 || i % 4 !== 2)) this.lame(n + (tour % 4 === 2 ? 12 : 0), t, 0.3, 1.1, this.band);
        if (i % 6 === 0) this.ton(92, t, 0.2, "sine", 0.6, 52, this.band); if (i % 3 === 1) this.bruit(t, 0.06, 3800, 0.8, 0.22, this.band); if (i % 12 === 0) this.bruit(t, 2.8, 2400, 0.4, 0.11, this.band);
        this.next += temps; this.step++;
      }
    }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
