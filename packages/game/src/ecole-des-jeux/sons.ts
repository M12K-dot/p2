import type { Bruit } from "./types";

/**
 * Les sons du lycée, fabriqués sur place : jetons d'os, papier épais, sceau, cloche, et une musique
 * de violoncelle pincé et de célesta, lente. Aucun fichier. Bruits et musique se coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
export class SonsEcole {
  private ctx: AudioContext | null = null; private out!: GainNode; private fosse!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.fosse = c.createGain(); this.fosse.gain.value = 0.13; this.fosse.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private note(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  private grain(at: number, len: number, f: number, q: number, g: number) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(this.out); s.start(at, (f * 3) % 0.6); s.stop(at + len + 0.02); }
  private celesta(list: [number, number, number?][], bus: AudioNode = this.out) { const t = this.ctx!.currentTime; for (const [m, at, g = 0.17] of list) { this.note(N(m), t + at, 0.9, "sine", g, undefined, bus); this.note(N(m) * 3.01, t + at, 0.25, "sine", g * 0.22, undefined, bus); } }
  play(name: Bruit) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "carte": this.grain(t, 0.06, 2400, 0.9, 0.24); break;
      case "jeton": for (let i = 0; i < 3; i++) { this.note(1900 + i * 260, t + i * 0.055, 0.05, "triangle", 0.09); this.grain(t + i * 0.055, 0.025, 4200, 3, 0.16); } break;
      case "sceau": this.note(105, t, 0.16, "sine", 0.5, 48); this.grain(t, 0.05, 900, 0.8, 0.3); break;
      case "souffle": this.grain(t, 0.5, 420, 0.6, 0.16); this.note(62, t, 0.6, "sine", 0.24, 55); break;
      case "juste": this.celesta([[76, 0], [83, 0.09]]); break;
      case "rate": this.note(N(56), t, 0.28, "triangle", 0.16, N(53)); break;
      case "revele": this.celesta([[64, 0, 0.1], [71, 0.06, 0.1], [76, 0.12, 0.12], [80, 0.18, 0.12]]); break;
      case "tour": for (let i = 0; i < 14; i++) this.grain(t + 0.045 * i * (1 + i * 0.07), 0.02, 3200, 4, 0.2); break;
      case "marteau": this.note(180, t, 0.09, "square", 0.2, 90); this.grain(t, 0.05, 1300, 1, 0.4); this.note(180, t + 0.2, 0.09, "square", 0.24, 90); this.grain(t + 0.2, 0.05, 1300, 1, 0.45); break;
      case "cadran": for (let i = 0; i < 4; i++) this.note(2600 - i * 300, t + i * 0.07, 0.03, "square", 0.05); break;
      case "chute": for (let i = 0; i < 9; i++) this.note(2300 - i * 170, t + i * 0.045 + (i % 3) * 0.01, 0.06, "triangle", 0.1); this.note(80, t + 0.36, 0.25, "sine", 0.4, 45); break;
      case "cloche": this.celesta([[72, 0, 0.2], [79, 0.01, 0.1], [84, 0.02, 0.07]]); break;
      case "compte": this.note(N(60), t, 0.1, "triangle", 0.14); break;
      case "victoire": this.celesta([[64, 0], [68, 0.12], [71, 0.24], [76, 0.36], [80, 0.5], [83, 0.5, 0.12]]); break;
      case "defaite": this.celesta([[71, 0], [67, 0.24], [64, 0.5, 0.2]]); break;
    }
  }
  /** Trois temps lents en mi mineur : basse pincée, célesta rare. Discret, et jamais pressant. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0; const beat = 60 / 84;
    const basse = [40, 47, 43, 38, 45, 42, 36, 43, 40, 35, 42, 47], chant: Record<number, number> = { 1: 71, 5: 74, 8: 76, 13: 72, 17: 71, 20: 67, 25: 69, 29: 71, 34: 66 };
    this.timer = setInterval(() => { while (this.next < c.currentTime + 0.3) { const i = this.step % 36, t = this.next; if (i % 3 === 0) { const f = N(basse[i / 3]!); this.note(f, t, 0.9, "triangle", 0.8, undefined, this.fosse); this.note(f * 2, t, 0.3, "sine", 0.2, undefined, this.fosse); } else this.note(N(basse[Math.floor(i / 3)]! + 19 + (i % 3) * 3), t, 0.22, "sine", 0.16, undefined, this.fosse); const m = chant[i]; if (m) { this.note(N(m), t, 1.3, "sine", 0.36, undefined, this.fosse); this.note(N(m) * 3, t, 0.3, "sine", 0.05, undefined, this.fosse); } this.next += beat; this.step++; } }, 100);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
