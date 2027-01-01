import type { SoundName } from "./types";

/**
 * Les bruits de L'Âge de l'Étincelle, fabriqués sur place : l'enclume, la vapeur, la pierre, l'eau,
 * et une sanza à lames de métal pour la musique. Aucun fichier à télécharger. Bruits et musique se
 * coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Deux mains de sanza sur douze temps, en gamme de cinq notes : la gauche marque trois, la droite marque quatre. */
const LEFT = [[45, 52, 57, 52], [43, 50, 55, 50], [40, 47, 52, 47], [45, 52, 57, 60]] as const;
const RIGHT: readonly (readonly (readonly [step: number, note: number])[])[] = [
  [[0, 69], [4, 72], [7, 74], [10, 72]], [[1, 71], [4, 67], [8, 69]], [[0, 64], [3, 67], [6, 69], [9, 71]], [[2, 72], [5, 69], [8, 67], [11, 64]],
  [[0, 76], [3, 74], [7, 72], [10, 69]], [[1, 71], [5, 74], [8, 71]], [[0, 67], [4, 64], [7, 67], [10, 69]], [[2, 69], [6, 64]],
];

export class SparkAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private band!: GainNode; private grain!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()), bus = (g: number) => { const x = c.createGain(); x.gain.value = g; x.connect(c.destination); return x; };
      this.out = bus(0.5); this.band = bus(0.2); this.grain = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.grain.getChannelData(0); let brown = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; brown = (brown + 0.04 * w) / 1.04; d[i] = w * 0.55 + brown * 3; }
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (!music) this.stop(); if (music || effects) this.wake(); }
  /** Un corps qui sonne : une fondamentale et ses partiels, chacun s'éteint à son rythme. */
  private ring(f: number, at: number, len: number, g: number, partials: readonly (readonly [ratio: number, gain: number, len: number])[] = [[1, 1, 1]], bus: AudioNode = this.out, slide = 1) {
    const c = this.ctx!;
    for (const [q, k, l] of partials) { const o = c.createOscillator(), v = c.createGain(), end = at + len * l; o.frequency.setValueAtTime(f * q, at); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * q * slide, end); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g * k, at + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, end); o.connect(v).connect(bus); o.start(at); o.stop(end + 0.03); }
  }
  /** Un souffle filtré : vapeur, gravier, cendre. */
  private air(at: number, len: number, from: number, to: number, g: number, q = 0.9, swell = 0) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.grain; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(from, at); b.frequency.exponentialRampToValueAtTime(to, at + len);
    v.gain.setValueAtTime(swell ? 0.0001 : g, at); if (swell) v.gain.exponentialRampToValueAtTime(g, at + swell); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (from * 3) % 0.7); s.stop(at + len + 0.02);
  }
  private anvil(at: number, f: number, g: number) { this.ring(f, at, 0.5, g, [[1, 1, 0.5], [2.76, 0.6, 1], [5.4, 0.35, 0.7], [8.9, 0.15, 0.3]]); this.air(at, 0.03, 2600, 1800, g * 0.8); }
  /** Une lame de sanza, avec le petit frisement du métal. */
  private tine(f: number, at: number, g: number, bus: AudioNode = this.out) { this.ring(f, at, 1.1, g, [[1, 1, 1], [2.01, 0.12, 0.35], [6.2, 0.08, 0.08]], bus); }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "marteau": this.anvil(t, 520, 0.2); break;
      case "souffle": this.air(t, 0.55, 260, 900, 0.5, 0.7, 0.22); break;
      case "goutte": this.ring(720, t, 0.12, 0.25, undefined, undefined, 1.9); this.ring(980, t + 0.1, 0.09, 0.12, undefined, undefined, 1.7); break;
      case "vapeur": this.air(t, 0.7, 3200, 1400, 0.3, 0.5, 0.05); break;
      case "pas": this.air(t, 0.07, 420, 260, 0.7, 1.4); this.air(t + 0.13, 0.06, 360, 240, 0.5, 1.4); break;
      case "roue": for (let i = 0; i < 5; i++) this.ring(190 + (i % 2) * 40, t + i * 0.07, 0.05, 0.16, [[1, 1, 1], [3.2, 0.5, 0.5]]); break;
      case "pierre": this.air(t, 0.12, 900, 380, 0.9, 1.1); this.ring(150, t, 0.1, 0.3, undefined, undefined, 0.5); break;
      case "etincelle": this.air(t, 0.05, 6200, 5200, 0.3, 2); this.tine(N(81), t + 0.02, 0.18); this.tine(N(88), t + 0.09, 0.14); break;
      case "casse": this.air(t, 0.22, 4200, 1600, 0.6, 0.6); for (let i = 0; i < 4; i++) this.ring(1900 + i * 430, t + 0.02 + i * 0.035, 0.12, 0.09); break;
      case "cloche": this.anvil(t, 392, 0.24); this.anvil(t + 0.24, 523, 0.18); break;
      case "eteint": this.air(t, 0.9, 2400, 300, 0.45, 0.6, 0.03); this.ring(196, t, 0.8, 0.14, undefined, undefined, 0.6); break;
      case "victoire": [57, 64, 69, 72, 76, 81].forEach((n, i) => { this.tine(N(n), t + i * 0.13, 0.26); if (i % 2 === 0) this.anvil(t + i * 0.13, 440, 0.07); }); break;
      case "defaite": [69, 67, 64, 57].forEach((n, i) => this.tine(N(n), t + i * 0.26, 0.24)); break;
      case "compte": this.anvil(t, 330, 0.14); break;
      case "touche": this.ring(260, t, 0.06, 0.2, [[1, 1, 1], [2.4, 0.4, 0.5]]); break;
      case "rate": this.ring(170, t, 0.22, 0.2, [[1, 1, 1], [1.06, 0.7, 1]], undefined, 0.75); break;
    }
  }
  /** La sanza, un hochet de graines et un cœur de tambour : huit mesures de douze temps, lentes. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0; const beat = 60 / 76 / 3;
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.25) {
        const bar = Math.floor(this.step / 12) % 8, i = this.step % 12, t = this.next;
        if (i % 3 === 0) this.tine(N(LEFT[bar % 4]![i / 3]!), t, 0.5, this.band);
        for (const [at, n] of RIGHT[bar]!) if (at === i) this.tine(N(n), t, 0.42, this.band);
        if (i === 0 || i === 7) this.ring(82, t, 0.3, i ? 0.3 : 0.5, undefined, this.band, 0.6);
        if (i % 2 === 0) this.seed(t, i % 4 === 0 ? 0.12 : 0.06);
        this.next += beat; this.step++;
      }
    }, 90);
  }
  private seed(at: number, g: number) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.grain; b.type = "highpass"; b.frequency.value = 5200; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + 0.05); s.connect(b).connect(v).connect(this.band); s.start(at, (this.step * 0.037) % 0.8); s.stop(at + 0.07); }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
