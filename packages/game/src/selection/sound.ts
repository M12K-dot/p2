import type { SoundName } from "./plan";

/**
 * Les bruits du Cratère, fabriqués sur place : tambours, tribunes, sifflet, ballon.
 * Aucun fichier à télécharger. Bruits et musique se coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class SelectionAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private band!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.band = c.createGain(); this.band.gain.value = 0.17; this.band.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (!music) this.stop(); if (effects || music) this.wake(); }
  private tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  private hiss(at: number, len: number, f: number, q: number, g: number, o: { type?: BiquadFilterType; rise?: number; bus?: AudioNode } = {}) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = o.type ?? "bandpass"; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + (o.rise ?? 0.004)); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(o.bus ?? this.out); s.start(at, (f * 7) % 1.2); s.stop(at + len + 0.02); }
  /** Peau tendue : un coup grave qui tombe, un claquement sec. */
  private drum(at: number, f: number, g: number, bus?: AudioNode) { this.tone(f, at, 0.26, "sine", g, f * 0.45, bus); this.hiss(at, 0.03, 1900, 0.8, g * 0.35, { bus }); }
  /** Les tribunes : trois bandes de souffle qui enflent, comme des voix au loin. */
  private crowd(at: number, len: number, g: number) { for (const [f, k] of [[520, 1], [930, 0.7], [1650, 0.35]] as const) this.hiss(at, len, f, 1.6, g * k, { rise: len * 0.3 }); }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "tir": this.tone(150, t, 0.09, "sine", 0.5, 60); this.hiss(t + 0.02, 0.22, 1100, 0.7, 0.14, { rise: 0.06 }); break;
      case "impact": this.tone(210, t, 0.1, "triangle", 0.4, 90); this.hiss(t, 0.06, 900, 0.9, 0.35); break;
      case "but": this.hiss(t, 0.18, 3000, 0.6, 0.2); this.crowd(t + 0.05, 1.5, 0.32); for (const [n, at] of [[62, 0.05], [66, 0.05], [69, 0.05], [74, 0.26]] as const) this.tone(N(n), t + at, 0.6, "sawtooth", 0.06); break;
      case "rate": this.tone(180, t, 0.24, "triangle", 0.2, 105); break;
      case "gong": this.tone(98, t, 1.6, "sine", 0.5, 92); this.tone(147.3, t, 1.1, "sine", 0.22); this.tone(263, t, 0.7, "triangle", 0.1); this.hiss(t, 0.5, 2600, 0.5, 0.12); break;
      case "foule": this.crowd(t, 1.1, 0.24); break;
      case "sifflet": for (let i = 0; i < 2; i++) { this.tone(2350, t + i * 0.16, 0.13, "square", 0.05, 2420); this.tone(2480, t + i * 0.16, 0.13, "sine", 0.08); } break;
      case "pas": this.hiss(t, 0.05, 420, 1.4, 0.4); break;
      case "monte": [57, 62, 66, 69].forEach((n, i) => this.drum(t + i * 0.07, N(n) / 2, 0.28)); break;
      case "brise": this.hiss(t, 0.4, 1300, 0.6, 0.45); this.tone(120, t, 0.32, "square", 0.12, 38); break;
      case "toucher": this.hiss(t, 0.035, 2100, 1.2, 0.22); break;
      case "compte": this.drum(t, 120, 0.5); break;
      case "feu": this.hiss(t, 0.5, 700, 0.5, 0.3, { rise: 0.12 }); this.tone(90, t, 0.4, "sawtooth", 0.06, 180); break;
      case "victoire": this.crowd(t, 2.6, 0.36); ([[62, 0], [62, 0.14], [62, 0.28], [66, 0.42], [69, 0.62], [74, 0.84]] as const).forEach(([n, at]) => { this.tone(N(n), t + at, n === 74 ? 1.1 : 0.2, "sawtooth", 0.08); this.tone(N(n - 12), t + at, n === 74 ? 1.1 : 0.2, "square", 0.04); this.drum(t + at, 100, 0.3); }); break;
      case "defaite": ([[62, 0], [61, 0.26], [57, 0.54]] as const).forEach(([n, at]) => this.tone(N(n), t + at, n === 57 ? 1 : 0.28, "triangle", 0.2)); this.drum(t + 0.54, 70, 0.4); break;
    }
  }
  /** Une batterie de tambours en 12/8, avec cloche et basse : le bruit d'un stade qui attend. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0; const beat = 60 / 118 / 3, bell = "x.x.xx.x.x.x", low = "x.....x..x..", mid = "..xx....xx.x", bass = [38, 38, 41, 36];
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.25) {
        const i = this.step % 12, bar = Math.floor(this.step / 12), t = this.next, full = bar % 8 >= 2;
        if (low[i] === "x") this.drum(t, 86, 0.8, this.band);
        if (full && mid[i] === "x") this.drum(t, i % 2 ? 190 : 235, 0.34, this.band);
        if (bell[i] === "x") { this.tone(812, t, 0.07, "square", 0.07, undefined, this.band); this.tone(1190, t, 0.05, "sine", 0.1, undefined, this.band); }
        this.hiss(t, 0.035, 7200, 0.7, i % 3 === 0 ? 0.13 : 0.06, { type: "highpass", bus: this.band });
        if (full && (i === 0 || i === 7)) this.tone(N(bass[bar % 4]!), t, 0.36, "triangle", 0.7, undefined, this.band);
        this.next += beat; this.step++;
      }
    }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
