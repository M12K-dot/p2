import type { CitesSound } from "./types";

/** Les bruits des Cités Libres, fabriqués sur place : bois des ponts, cloches de l'hôtel de ville, vent d'altitude, et une petite boîte à musique. Rien à télécharger. */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class CitesAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private bed!: GainNode; private noise!: AudioBuffer; private air: { s: AudioBufferSourceNode; l: OscillatorNode } | null = null; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!A) return;
      const c = (this.ctx = new A()); this.out = c.createGain(); this.out.gain.value = 0.45; this.out.connect(c.destination); this.bed = c.createGain(); this.bed.gain.value = 0.1; this.bed.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private ton(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out, soft = 0.005) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.05); }
  private air1(at: number, len: number, f: number, q: number, g: number, to?: number, type: BiquadFilterType = "bandpass") { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + len); b.Q.value = q; v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + Math.min(0.05, len * 0.3)); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (f * 3) % 1); s.stop(at + len + 0.02); }
  /** Une cloche claire : la quinte et la tierce mineure sonnent au-dessus. */
  private cloche(n: number, at: number, g = 0.16, len = 1.3, bus: AudioNode = this.out) { const f = N(n); for (const [k, a, l] of [[1, 1, 1], [2, 0.5, 0.7], [2.4, 0.32, 0.5], [3, 0.2, 0.35], [4.2, 0.1, 0.2]] as const) this.ton(f * k, at, len * l, "sine", g * a, undefined, bus); }
  private bois(at: number, n = 50, g = 0.3) { this.ton(N(n), at, 0.1, "triangle", g, N(n) * 0.7); this.air1(at, 0.04, 1400, 2, g * 0.5); }
  /** Une dent de boîte à musique. */
  private dent(n: number, at: number, g: number, bus: AudioNode = this.out) { const f = N(n); this.ton(f, at, 0.75, "sine", g, undefined, bus); this.ton(f * 4, at, 0.2, "sine", g * 0.22, undefined, bus); }
  play(name: CitesSound) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "pas": this.bois(t, 57, 0.16); break;
      case "bois": this.bois(t, 48); this.bois(t + 0.09, 53, 0.22); break;
      case "pierre": for (const [i, n] of [43, 46, 41].entries()) { this.ton(N(n), t + i * 0.1, 0.12, "sine", 0.36, N(n) * 0.6); this.air1(t + i * 0.1, 0.05, 2400, 1, 0.14); } break;
      case "cloche": this.cloche(74, t); this.cloche(69, t + 0.28, 0.12); break;
      case "pieces": for (const [i, n] of [91, 96, 93, 98].entries()) this.ton(N(n), t + i * 0.05, 0.2, "square", 0.022); break;
      case "vent": this.air1(t, 1.1, 420, 0.8, 0.5, 1300); break;
      case "souffle": this.air1(t, 0.5, 300, 0.7, 0.45, 900); this.ton(N(57), t, 0.4, "sine", 0.1, N(64)); break;
      case "tonnerre": this.air1(t, 1.3, 190, 0.5, 0.9, 60, "lowpass"); this.ton(58, t, 0.9, "sine", 0.34, 34); break;
      case "feuille": this.air1(t, 0.16, 4200, 0.9, 0.12, 2600); this.air1(t + 0.11, 0.14, 5200, 0.9, 0.09, 3000); break;
      case "vole": this.air1(t, 0.3, 700, 1.6, 0.16, 2100); break;
      case "bravo": for (const [i, n] of [69, 73, 76, 81].entries()) this.dent(n + 12, t + i * 0.075, 0.12); this.cloche(81, t + 0.3, 0.09, 0.9); break;
      case "rate": this.ton(N(57), t, 0.35, "triangle", 0.14, N(54)); this.ton(N(50), t + 0.2, 0.5, "triangle", 0.13, N(47)); this.air1(t + 0.34, 0.4, 900, 0.6, 0.1, 300); break;
      case "vote": for (const d of [0, 0.13]) { this.ton(150, t + d, 0.09, "square", 0.09, 80); this.air1(t + d, 0.05, 900, 1, 0.2); } break;
      case "chute": this.ton(N(50), t, 0.55, "sawtooth", 0.09, N(33)); for (let i = 0; i < 7; i++) this.air1(t + 0.35 + i * 0.05, 0.07, 500 + 260 * (i % 3), 1.4, 0.26 - i * 0.025); break;
      case "porte": this.ton(74, t, 0.5, "sine", 0.4, 44); this.air1(t, 0.35, 520, 0.8, 0.5, 150); this.cloche(62, t + 0.2, 0.12); break;
    }
  }
  /** Le vent d'altitude, et une boîte à musique en trois temps. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), l = c.createOscillator(), a = c.createGain(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = "bandpass"; f.frequency.value = 380; f.Q.value = 0.9; l.frequency.value = 0.07; a.gain.value = 190; l.connect(a).connect(f.frequency); g.gain.value = 0.5; s.connect(f).connect(g).connect(this.bed); s.start(); l.start(); this.air = { s, l };
    this.next = c.currentTime + 0.3; this.step = 0; const beat = 60 / 96 / 2;
    // ré dorien, en trois temps : une phrase qui monte, une qui redescend, puis un silence
    const air = [74, 0, 77, 81, 0, 79, 77, 0, 74, 76, 0, 72, 74, 0, 69, 72, 0, 74, 76, 0, 77, 74, 0, 0, 81, 0, 84, 83, 0, 81, 79, 0, 76, 77, 0, 74, 72, 0, 69, 71, 0, 72, 74, 0, 0, 0, 0, 0], basse = [50, 57, 53, 60, 48, 55, 50, 57];
    this.timer = setInterval(() => { while (this.next < c.currentTime + 0.3) { const i = this.step % 48, tour = Math.floor(this.step / 48) % 3, t = this.next, n = air[i]!; if (n && !(tour === 2 && i % 4 === 1)) this.dent(n + (tour === 1 && i > 23 ? 12 : 0), t, i % 6 ? 0.34 : 0.46, this.bed); if (i % 6 === 0) this.ton(N(basse[i / 6]!), t, 1.2, "sine", 0.7, undefined, this.bed, 0.02); else if (i % 2 === 0) this.ton(N(basse[Math.floor(i / 6)]! + 12), t, 0.3, "triangle", 0.18, undefined, this.bed, 0.01); this.next += beat; this.step++; } }, 100);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } try { this.air?.s.stop(); this.air?.l.stop(); } catch { /* déjà coupé */ } this.air = null; }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
