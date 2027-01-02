import type { PlateauSound } from "./types";

/** Les bruits du Grand Plateau, fabriqués sur place : galets, sable, vent, et un petit xylophone de pierre. Rien à télécharger. */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class PlateauAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private bed!: GainNode; private noise!: AudioBuffer; private wind: { s: AudioBufferSourceNode; l: OscillatorNode } | null = null; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.bed = c.createGain(); this.bed.gain.value = 0.12; this.bed.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out, soft = 0.004) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.05); }
  private hiss(at: number, len: number, f: number, q: number, g: number, to?: number, type: BiquadFilterType = "bandpass") { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + len); b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (f * 3) % 1); s.stop(at + len + 0.02); }
  /** Une lame de pierre frappée : fondamentale courte, partiels qui ne sont pas justes. */
  private lame(n: number, at: number, g = 0.22, len = 0.7, bus: AudioNode = this.out) { const f = N(n); this.tone(f, at, len, "sine", g, undefined, bus); this.tone(f * 2.76, at, len * 0.35, "sine", g * 0.3, undefined, bus); this.tone(f * 5.4, at, len * 0.12, "sine", g * 0.16, undefined, bus); }
  /** Deux galets qui se touchent. */
  private galet(at: number, g = 1) { this.tone(1250 + 260 * Math.random(), at, 0.045, "triangle", 0.22 * g, 820); this.tone(210, at, 0.08, "sine", 0.34 * g, 120); this.hiss(at, 0.03, 3200, 1.4, 0.22 * g); }
  play(name: PlateauSound) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "pierre": this.galet(t); break;
      case "touche": this.galet(t, 0.45); break;
      case "sable": this.hiss(t, 0.42, 5200, 0.6, 0.2, 1500); break;
      case "juste": this.lame(76, t, 0.2, 0.6); this.lame(83, t + 0.09, 0.2, 0.9); break;
      case "faux": this.hiss(t, 0.55, 2600, 0.5, 0.22, 500); this.lame(52, t, 0.16, 0.5); break;
      case "capture": for (const [i, d] of [0, 0.06, 0.13, 0.19].entries()) this.galet(t + d, 1 - i * 0.18); this.lame(64, t + 0.2, 0.18, 0.6); break;
      case "eboulis": for (let i = 0; i < 9; i++) this.galet(t + i * 0.055 + Math.random() * 0.03, 0.9 - i * 0.07); this.hiss(t, 0.7, 320, 0.5, 0.6, 140, "lowpass"); break;
      case "gong": this.tone(N(45), t, 1.7, "sine", 0.3); this.tone(N(45) * 2.4, t, 1, "sine", 0.1); this.tone(N(45) * 3.9, t, 0.5, "sine", 0.05); break;
      case "corde": this.tone(N(50), t, 0.35, "sawtooth", 0.07, N(50) * 1.02); this.hiss(t, 0.22, 900, 3, 0.16, 1700); break;
      case "eau": this.hiss(t, 1, 500, 0.6, 0.5, 1500, "lowpass"); for (const d of [0.1, 0.3, 0.42]) this.tone(620, t + d, 0.12, "sine", 0.09, 1250); break;
      case "gemme": for (const [i, n] of [88, 92, 95, 100].entries()) this.tone(N(n), t + i * 0.055, 0.5, "sine", 0.09); break;
      case "rouage": for (let i = 0; i < 5; i++) this.hiss(t + i * 0.08, 0.03, 1700, 4, 0.34); this.tone(90, t, 0.42, "triangle", 0.2, 70); break;
      case "compte": this.lame(69, t, 0.16, 0.25); break;
      case "victoire": for (const [i, n] of [57, 62, 64, 69, 74, 76, 81].entries()) this.lame(n, t + i * 0.12, 0.2, 1.1); this.tone(N(38), t + 0.72, 1.8, "sine", 0.26); break;
      case "defaite": for (const [i, n] of [69, 64, 62, 57].entries()) this.lame(n, t + i * 0.26, 0.17, 1); this.hiss(t + 0.9, 1.1, 1500, 0.4, 0.1, 500); break;
    }
  }
  /** Le vent sur le sable, et un xylophone de pierre qui tourne sur cinq notes. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), l = c.createOscillator(), a = c.createGain(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 0.7; l.frequency.value = 0.09; a.gain.value = 260; l.connect(a).connect(f.frequency); g.gain.value = 0.55; s.connect(f).connect(g).connect(this.bed); s.start(); l.start(); this.wind = { s, l };
    this.next = c.currentTime + 0.3; this.step = 0; const beat = 60 / 104 / 2, tune = [57, 0, 64, 69, 0, 64, 67, 0, 62, 0, 69, 74, 0, 69, 64, 0, 60, 0, 67, 72, 0, 67, 64, 0, 62, 0, 69, 0, 64, 62, 57, 0], low: Record<number, number> = { 0: 33, 6: 33, 8: 38, 14: 38, 16: 36, 22: 36, 24: 38, 28: 40 };
    this.timer = setInterval(() => { while (this.next < c.currentTime + 0.3) { const i = this.step % 32, turn = Math.floor(this.step / 32) % 4, t = this.next + (i % 2 ? beat * 0.12 : 0), n = tune[i]; if (n && !(turn === 3 && i % 3 === 0)) this.lame(n + (turn === 2 ? 12 : 0), t, i % 8 ? 0.34 : 0.5, 0.8, this.bed); const b = low[i]; if (b) this.tone(N(b), t, 0.5, "sine", 0.8, undefined, this.bed, 0.01); this.next += beat; this.step++; } }, 100);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } try { this.wind?.s.stop(); this.wind?.l.stop(); } catch { /* déjà coupé */ } this.wind = null; }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
