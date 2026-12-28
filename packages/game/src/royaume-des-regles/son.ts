import type { RegleSound } from "./types";

/** Les bruits du royaume, fabriqués sur place : bois qui claque, piano jouet, boîte à musique. Rien à télécharger. */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class RegleAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private bed!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return;
      const c = (this.ctx = new A()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.bed = c.createGain(); this.bed.gain.value = 0.12; this.bed.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.05); }
  private grain(at: number, len: number, f: number, q: number, g: number) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (f * 7) % 0.7); s.stop(at + len + 0.02); }
  /** Un bloc de bois frappé. */
  private bloc(at: number, f = 620, g = 0.34) { this.tone(f, at, 0.09, "sine", g, f * 0.72); this.tone(f * 2.71, at, 0.035, "sine", g * 0.4); this.grain(at, 0.02, f * 3, 2, g * 0.6); }
  /** Piano jouet : une lame de métal, un peu fausse, qui meurt vite. */
  private jouet(n: number, at: number, g = 0.18, len = 0.7, bus: AudioNode = this.out) { const f = N(n); this.tone(f, at, len, "triangle", g, undefined, bus); this.tone(f * 3.98, at, len * 0.35, "sine", g * 0.3, undefined, bus); this.tone(f * 6.1, at, len * 0.12, "sine", g * 0.12, undefined, bus); }
  play(name: RegleSound) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "bois": this.bloc(t, 700, 0.22); break; case "pose": this.bloc(t, 430); break; case "saut": this.bloc(t, 560, 0.2); this.bloc(t + 0.09, 760, 0.16); break;
      case "glisse": this.grain(t, 0.24, 900, 0.9, 0.16); break; case "carte": this.grain(t, 0.08, 3600, 0.8, 0.26); this.bloc(t + 0.06, 880, 0.1); break; case "encre": this.grain(t, 0.18, 2600, 1.4, 0.2); break;
      case "porte": this.tone(110, t, 0.5, "sawtooth", 0.05, 74); this.bloc(t + 0.42, 210, 0.4); break; case "sceau": this.bloc(t, 180, 0.5); this.jouet(67, t + 0.05, 0.08); break; case "levier": for (let i = 0; i < 4; i++) this.bloc(t + i * 0.045, 520 + i * 120, 0.13); break;
      case "juste": this.jouet(79, t); this.jouet(84, t + 0.09); break; case "faux": this.jouet(62, t, 0.14); this.jouet(61, t + 0.13, 0.12); break; case "piece": this.jouet(91, t, 0.12, 0.4); this.jouet(96, t + 0.05, 0.1, 0.5); break;
      case "flamme": this.grain(t, 0.16, 1500, 0.7, 0.14); this.jouet(76, t + 0.05, 0.1); break; case "graine": this.bloc(t, 980, 0.13); break; case "couronne": for (const [i, n] of [79, 83, 86].entries()) this.jouet(n, t + i * 0.07, 0.15); break; case "compte": this.bloc(t, 520, 0.3); break;
      case "victoire": for (const [i, n] of [72, 76, 79, 84, 79, 84, 88].entries()) this.jouet(n, t + i * 0.12, 0.17, 0.9); break; case "defaite": for (const [i, n] of [76, 72, 69, 64].entries()) this.jouet(n, t + i * 0.2, 0.15, 0.9); break;
    }
  }
  /** Une valse de boîte à musique : la reine tourne toujours du même côté. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.2; this.step = 0; const beat = 60 / 138, bass = [48, 43, 45, 40, 41, 48, 38, 43], chord = [[64, 67], [62, 67], [60, 64], [59, 64], [60, 65], [60, 64], [62, 65], [59, 65]];
    const air: (number | null)[] = [76, null, 79, 83, null, 81, 79, null, 76, 71, null, null, 72, null, 76, 79, null, 76, 77, 74, null, 71, null, null, 84, null, 83, 79, null, 83, 81, null, 79, 76, null, null, 77, null, 81, 79, 76, 72, 74, null, 71, 67, null, null];
    this.timer = setInterval(() => { while (this.next < c.currentTime + 0.25) { const i = this.step % 48, bar = Math.floor(i / 3) % 8, k = i % 3; if (k === 0) this.jouet(bass[bar]!, this.next, 0.42, 0.8, this.bed); else for (const n of chord[bar]!) this.jouet(n, this.next, 0.16, 0.3, this.bed); const m = air[i]; if (m && Math.floor(this.step / 48) % 3 !== 2) this.jouet(m, this.next, 0.4, 0.9, this.bed); this.next += beat; this.step++; } }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
