import type { SoundName } from "./types";

/**
 * Les bruits du Domaine, fabriqués sur place : des clés, une grille, des pas sur les dalles, le vent
 * sous une porte. La musique est une valse de boîte à musique, avec un tic-tac d'horloge et une
 * basse pincée. Aucun fichier à télécharger. Bruits et musique se coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Une mesure à trois temps par ligne : la basse, puis l'accord posé sur les temps deux et trois. */
const BASS = [[38, 62, 65, 69], [33, 61, 64, 67], [34, 62, 65, 70], [36, 60, 64, 67], [38, 62, 65, 69], [31, 62, 67, 70], [33, 61, 64, 69], [38, 62, 65, 69]] as const;
/** Le chant : [croche de la mesure, note]. */
const SONG: readonly (readonly (readonly [at: number, note: number])[])[] = [
  [[0, 81], [2, 77], [4, 74]], [[0, 76], [3, 79], [4, 76]], [[0, 77], [2, 82], [5, 81]], [[0, 79], [4, 76]], [[1, 74], [2, 77], [4, 81]], [[0, 82], [3, 79], [5, 77]], [[0, 76], [2, 73], [4, 76]], [[0, 74]],
  [[0, 69], [2, 74], [4, 77]], [[0, 79], [4, 73]], [[1, 74], [3, 77], [5, 82]], [[0, 84], [2, 79], [4, 76]], [[0, 81], [3, 77]], [[0, 74], [2, 79], [4, 82]], [[0, 81], [2, 79], [4, 76]], [[0, 74], [3, 86]],
];

export class DuskAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private band!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()), bus = (g: number) => { const x = c.createGain(); x.gain.value = g; x.connect(c.destination); return x; };
      this.out = bus(0.5); this.band = bus(0.16); this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (!music) this.stop(); if (music || effects) this.wake(); }
  private tone(f: number, at: number, len: number, g: number, type: OscillatorType = "sine", to = f, bus: AudioNode = this.out, attack = 0.005) {
    const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + len);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + attack); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03);
  }
  private hiss(at: number, len: number, from: number, to: number, g: number, q = 1, swell = 0.004) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(from, at); b.frequency.exponentialRampToValueAtTime(to, at + len);
    v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + swell); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (from * 7) % 0.8); s.stop(at + len + 0.02);
  }
  /** Une lame de boîte à musique : claire, courte, un peu fêlée. */
  private comb(n: number, at: number, g: number, bus: AudioNode = this.out) { this.tone(N(n), at, 1.3, g, "sine", N(n), bus); this.tone(N(n) * 3.01, at, 0.34, g * 0.28, "sine", N(n) * 3.01, bus); this.tone(N(n) * 7.3, at, 0.05, g * 0.2, "triangle", N(n) * 7.3, bus); }
  /** Du métal léger : trousseau, loquet, barreau. */
  private metal(f: number, at: number, g: number, len = 0.22) { for (const [q, k] of [[1, 1], [1.48, 0.7], [2.37, 0.5], [3.91, 0.3]] as const) this.tone(f * q, at, len * (1.2 - q * 0.14), g * k * 0.5, "triangle"); }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "pas": this.hiss(t, 0.05, 700, 380, 0.5, 1.6); this.tone(130, t, 0.06, 0.2, "sine", 80); this.hiss(t + 0.17, 0.05, 620, 340, 0.36, 1.6); break;
      case "cle": [1850, 2240, 1980, 2600].forEach((f, i) => this.metal(f, t + i * 0.05, 0.1, 0.16)); this.hiss(t + 0.24, 0.03, 2400, 1500, 0.5, 2); this.tone(210, t + 0.24, 0.07, 0.3, "square", 150); break;
      case "porte": this.hiss(t, 0.16, 300, 160, 0.9, 1.2); this.tone(98, t, 0.2, 0.5, "sine", 58); this.metal(900, t + 0.07, 0.08); break;
      case "grille": for (let i = 0; i < 6; i++) { this.metal(420 + (i % 3) * 70, t + i * 0.055, 0.12, 0.2); this.hiss(t + i * 0.055, 0.03, 1600, 900, 0.25, 2); } this.tone(72, t + 0.34, 0.36, 0.5, "sine", 45); break;
      case "lampe": this.tone(520, t, 0.5, 0.1, "triangle", 690, this.out, 0.12); this.hiss(t, 0.05, 5200, 3600, 0.24, 2); break;
      case "papier": this.hiss(t, 0.13, 3200, 5600, 0.3, 0.7, 0.04); this.hiss(t + 0.15, 0.1, 5200, 2600, 0.24, 0.7, 0.03); break;
      case "terre": this.hiss(t, 0.14, 520, 240, 0.9, 0.8); this.hiss(t + 0.15, 0.1, 1500, 800, 0.3, 0.7); break;
      case "eau": for (let i = 0; i < 4; i++) this.tone(480 + i * 130 + (i % 2) * 90, t + i * 0.06, 0.09, 0.14, "sine", 840 + i * 110); break;
      case "feu": for (let i = 0; i < 7; i++) this.hiss(t + i * 0.07 + (i % 3) * 0.02, 0.03, 2200 + (i % 4) * 700, 1200, 0.3, 3); this.hiss(t, 0.6, 260, 420, 0.3, 0.8, 0.2); break;
      case "vent": this.hiss(t, 0.9, 420, 900, 0.4, 3.2, 0.35); this.hiss(t + 0.2, 0.8, 1100, 620, 0.2, 4, 0.3); break;
      case "bois": this.tone(240, t, 0.07, 0.4, "triangle", 170); this.hiss(t, 0.04, 1400, 700, 0.4, 1.4); this.tone(190, t + 0.12, 0.07, 0.28, "triangle", 130); break;
      case "alarme": for (let i = 0; i < 3; i++) { this.comb(74, t + i * 0.24, 0.2); this.comb(68, t + i * 0.24 + 0.12, 0.2); } break;
      case "chuchote": for (let i = 0; i < 4; i++) this.hiss(t + i * 0.09, 0.07, 2600 + (i % 2) * 900, 3400, 0.16, 1.6, 0.03); break;
      case "victoire": [62, 69, 74, 77, 81, 86].forEach((n, i) => this.comb(n, t + i * 0.13, 0.26)); this.comb(74, t + 0.9, 0.2); this.comb(81, t + 0.9, 0.2); this.comb(86, t + 0.9, 0.2); break;
      case "defaite": [77, 74, 70, 69].forEach((n, i) => this.comb(n, t + i * 0.27, 0.2)); break;
      case "compte": this.comb(69, t, 0.22); this.hiss(t, 0.02, 3000, 2000, 0.3, 3); break;
      case "touche": this.tone(620, t, 0.05, 0.14, "triangle", 520); break;
      case "rate": this.tone(196, t, 0.16, 0.2, "triangle", 174); this.tone(165, t + 0.13, 0.2, 0.18, "triangle", 139); break;
    }
  }
  /** La valse : seize mesures de six croches, et l'horloge qui bat les temps. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0; const eighth = 60 / 126 / 2;
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.25) {
        const bar = Math.floor(this.step / 6) % 16, i = this.step % 6, t = this.next, chord = BASS[bar % 8]!;
        if (i === 0) this.tone(N(chord[0]), t, 0.5, 0.9, "triangle", N(chord[0]), this.band);
        if (i === 2 || i === 4) for (const n of chord.slice(1)) this.tone(N(n), t, 0.2, 0.16, "triangle", N(n), this.band);
        for (const [at, n] of SONG[bar]!) if (at === i) this.comb(n, t, 0.5, this.band);
        if (i % 2 === 0) this.tone(i ? 2100 : 1500, t, 0.025, 0.1, "square", 900, this.band);
        this.next += eighth; this.step++;
      }
    }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
