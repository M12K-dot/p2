import type { OmbreSound } from "./types";

/** Les bruits du Bureau, fabriqués sur place : pluie, corne de brume, machine à écrire, piano. Rien à télécharger. */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class OmbreAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private bed!: GainNode; private noise!: AudioBuffer; private rain: AudioBufferSourceNode | null = null; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.bed = c.createGain(); this.bed.gain.value = 0.13; this.bed.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out, soft = 0.01) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.05); }
  private hiss(at: number, len: number, f: number, q: number, g: number, type: BiquadFilterType = "bandpass") { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (f * 3) % 1); s.stop(at + len + 0.02); }
  /** Un piano lointain : trois harmoniques, longue résonance. */
  private piano(n: number, at: number, g = 0.2, len = 1.8, bus: AudioNode = this.out) { const f = N(n); this.tone(f, at, len, "triangle", g, undefined, bus, 0.004); this.tone(f * 2, at, len * 0.6, "sine", g * 0.35, undefined, bus, 0.004); this.tone(f * 3, at, len * 0.3, "sine", g * 0.14, undefined, bus, 0.004); }
  play(name: OmbreSound) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "store": for (let i = 0; i < 7; i++) this.hiss(t + i * 0.022, 0.04, 2600 + i * 160, 1.6, 0.13); break;
      case "papier": this.hiss(t, 0.12, 4200, 0.7, 0.2); break;
      case "punaise": this.tone(1500, t, 0.03, "square", 0.08, 700); this.hiss(t, 0.03, 2200, 2, 0.2); break;
      case "pas": for (const d of [0, 0.42, 0.84]) { this.hiss(t + d, 0.07, 240, 1.4, 0.5); this.tone(90, t + d, 0.07, "sine", 0.3, 55); } break;
      case "lampe": this.hiss(t, 0.02, 3600, 3, 0.3); this.tone(120, t + 0.01, 0.18, "sine", 0.05); break;
      case "juste": this.piano(74, t, 0.2, 0.9); this.piano(81, t + 0.1, 0.18, 1.2); break;
      case "faux": this.piano(50, t, 0.24, 1); this.piano(51, t, 0.18, 1); break;
      case "marteau": for (const d of [0, 0.16]) { this.tone(170, t + d, 0.1, "square", 0.22, 70); this.hiss(t + d, 0.05, 900, 1, 0.4); } break;
      case "murmure": for (let i = 0; i < 5; i++) this.hiss(t + i * 0.09, 0.08, 700 + ((i * 370) % 900), 5, 0.22); break;
      case "tonnerre": this.hiss(t, 1.2, 160, 0.5, 0.9, "lowpass"); this.hiss(t + 0.05, 0.25, 1200, 0.4, 0.3); break;
      case "machine": for (let i = 0; i < 6; i++) this.hiss(t + i * 0.07, 0.025, 2800, 2.4, 0.26); this.tone(2100, t + 0.46, 0.3, "sine", 0.08); break;
      case "cloche": this.tone(N(62), t, 1.6, "sine", 0.2); this.tone(N(62) * 2.76, t, 0.7, "sine", 0.07); break;
      case "fil": this.tone(500, t, 0.12, "triangle", 0.09, 820); break;
      case "compte": this.hiss(t, 0.03, 3000, 2, 0.3); break;
      case "victoire": for (const [i, n] of [50, 57, 62, 66, 69, 74].entries()) this.piano(n, t + i * 0.13, 0.2, 2.2); break;
      case "defaite": for (const [i, n] of [62, 61, 57, 50].entries()) this.piano(n, t + i * 0.3, 0.2, 2); break;
    }
  }
  /** Pluie sur la vitre, quelques notes, et de loin en loin la corne du port. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return;
    const s = (this.rain = c.createBufferSource()), f = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 950; const g = c.createGain(); g.gain.value = 0.32; s.connect(f).connect(g).connect(this.bed); s.start();
    this.next = c.currentTime + 0.3; this.step = 0; const beat = 60 / 63, left = [38, 45, 53, 45, 36, 43, 52, 43, 34, 41, 50, 41, 33, 40, 49, 43], tune: Record<number, number> = { 2: 77, 3: 76, 6: 72, 10: 74, 11: 70, 14: 69, 15: 73, 18: 81, 19: 77, 22: 79, 23: 76, 26: 74, 30: 73 };
    this.timer = setInterval(() => { while (this.next < c.currentTime + 0.3) { const i = this.step % 32, t = this.next; this.piano(left[i % 16]!, t, 0.5, 2.6, this.bed); const m = tune[i]; if (m) this.piano(m, t + beat * 0.5, 0.42, 2.4, this.bed); if (i === 28 && this.step % 64 === 28) this.tone(N(33), t, 3.4, "sawtooth", 0.12, N(32.6), this.bed, 0.6); this.next += beat; this.step++; } }, 100);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } try { this.rain?.stop(); } catch { /* déjà coupée */ } this.rain = null; }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
