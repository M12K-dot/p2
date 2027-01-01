import type { SoundName } from "./types";

/**
 * Les bruits de La Classe Furtive, fabriqués sur place : papier, encre, ressorts, vibraphone.
 * Aucun fichier à télécharger. Bruits et musique se coupent séparément.
 */
type Note = [freq: number, at: number, len: number, gain?: number];
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class FurtiveAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private band!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.band = c.createGain(); this.band.gain.value = 0.16; this.band.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  private hiss(at: number, len: number, f: number, q: number, g: number, type: BiquadFilterType = "bandpass", bus: AudioNode = this.out) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(bus); s.start(at, (f * 7) % 0.6); s.stop(at + len + 0.02); }
  private vibes(notes: Note[]) { const t = this.ctx!.currentTime; for (const [f, at, len, g = 0.22] of notes) { this.tone(f, t + at, len, "sine", g); this.tone(f * 4, t + at, len * 0.3, "sine", g * 0.18); } }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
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
      case "metal": for (const [f, g] of [[412, 0.16], [687, 0.11], [1130, 0.08], [1745, 0.05], [2610, 0.03]] as const) this.tone(f * (0.96 + Math.random() * 0.08), t, 0.5 + 90 / f, "sine", g); this.hiss(t, 0.05, 3400, 0.7, 0.4); break;
      case "choc": this.tone(150, t, 0.34, "sine", 0.9, 38); this.hiss(t, 0.16, 1100, 0.5, 0.75); this.hiss(t + 0.02, 0.3, 260, 0.8, 0.5); this.tone(520, t, 0.16, "triangle", 0.16, 190); break;
      case "explosion": this.tone(110, t, 0.95, "sine", 1, 24); this.hiss(t, 0.9, 420, 0.4, 0.95, "lowpass"); this.hiss(t, 0.22, 2600, 0.5, 0.5); for (let i = 0; i < 6; i++) this.hiss(t + 0.16 + i * 0.09, 0.06, 1800 + i * 400, 2, 0.16); break;
      case "lent": this.tone(92, t, 0.55, "sine", 0.55, 34); this.hiss(t, 0.5, 340, 1.4, 0.2); break;
      case "vapeur": this.hiss(t, 0.85, 5200, 0.5, 0.26, "highpass"); break;
      case "moteur": for (let i = 0; i < 9; i++) this.tone(70 + i * 7, t + i * 0.05, 0.07, "sawtooth", 0.06, 84 + i * 7); this.hiss(t, 0.5, 700, 2.5, 0.08); break;
      case "abri": this.hiss(t, 0.28, 480, 1, 0.4); this.tone(96, t + 0.24, 0.16, "sine", 0.55, 46); break;
      case "victoire": this.vibes([[N(67), 0, 0.3], [N(71), 0.12, 0.3], [N(74), 0.24, 0.3], [N(78), 0.36, 0.9], [N(83), 0.5, 1.2]]); break;
      case "defaite": this.vibes([[N(69), 0, 0.4], [N(68), 0.22, 0.4], [N(63), 0.46, 1.1]]); break;
    }
  }
  /** Contrebasse, balais et vibraphone : une boucle de huit mesures, lente et discrète. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0;
    const bass = [40, 43, 45, 46, 47, 46, 45, 43, 40, 43, 45, 47, 45, 43, 42, 38], tune: Record<number, number> = { 6: 71, 7: 74, 10: 73, 14: 71, 22: 70, 23: 71, 28: 66, 38: 71, 39: 74, 42: 76, 46: 73, 54: 71, 60: 64 };
    const beat = 60 / 104 / 2;
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.25) {
        const i = this.step % 64, t = this.next + (i % 2 ? beat * 0.18 : 0);
        if (i % 2 === 0) { const f = N(bass[(i / 2) % 16]!); this.tone(f, t, 0.34, "triangle", 0.7, undefined, this.band); }
        this.hiss(t, i % 4 === 2 ? 0.11 : 0.045, 6200, 0.7, i % 4 === 2 ? 0.2 : 0.09, "highpass", this.band);
        const m = tune[i]; if (m) { this.tone(N(m), t, 0.8, "sine", 0.4, undefined, this.band); this.tone(N(m) * 4, t, 0.2, "sine", 0.07, undefined, this.band); }
        this.next += beat; this.step++;
      }
    }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
