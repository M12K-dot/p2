import type { SoundName } from "./types";

/**
 * Les bruits des Trois Épreuves, fabriqués sur place : tambours de peau, lames de balafon, cordes
 * pincées, vent. Aucun fichier à télécharger. Bruits et musique se coupent séparément.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** Gamme à cinq sons sur ré : tout ce qui sonne ici s'y tient. */
const G = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84];

export class EpreuvesAudio {
  private ctx: AudioContext | null = null; private out!: GainNode; private air!: GainNode; private noise!: AudioBuffer; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.air = c.createGain(); this.air.gain.value = 0.15; this.air.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  private osc(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out, soft = 0.006) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + soft); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  private souffle(at: number, len: number, f: number, to: number, g: number, bus: AudioNode = this.out, q = 1.2) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + len * 0.35); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(bus); s.start(at, (f * 3) % 0.6); s.stop(at + len + 0.02); }
  /** Tambour de peau : une chute de hauteur et un claquement. */
  private peau(at: number, f: number, g: number, bus: AudioNode = this.out) { this.osc(f * 1.9, at, 0.34, "sine", g, f, bus); this.souffle(at, 0.04, 1300, 500, g * 0.35, bus); }
  /** Lame de bois : la note et sa quarte haute, très brèves. */
  private lame(at: number, n: number, g: number, bus: AudioNode = this.out) { this.osc(N(n), at, 0.42, "sine", g, undefined, bus, 0.003); this.osc(N(n) * 3.98, at, 0.09, "triangle", g * 0.3, undefined, bus, 0.002); }
  /** Corde pincée. */
  private corde(at: number, n: number, g: number, bus: AudioNode = this.out) { this.osc(N(n), at, 0.95, "triangle", g, N(n) * 0.997, bus, 0.004); this.osc(N(n) * 2, at, 0.4, "sine", g * 0.35, undefined, bus, 0.003); }
  play(name: SoundName) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (name) {
      case "pose": this.lame(t, G[8]!, 0.2); break;
      case "bois": this.lame(t, G[2]!, 0.34); this.lame(t + 0.07, G[2]!, 0.16); break;
      case "juste": this.lame(t, G[7]!, 0.28); this.lame(t + 0.09, G[9]!, 0.28); this.lame(t + 0.18, G[11]!, 0.3); break;
      case "rate": this.lame(t, G[4]!, 0.24); this.lame(t + 0.13, G[1]!, 0.26); break;
      case "tambour": this.peau(t, 74, 0.6); break;
      case "gong": this.osc(98, t, 2.4, "sine", 0.4, 95); this.osc(147, t, 1.7, "sine", 0.18, 144); this.osc(263, t, 1, "sine", 0.1, 259); this.souffle(t, 0.5, 900, 300, 0.1); break;
      case "souffle": this.souffle(t, 0.5, 500, 1900, 0.28); break;
      case "coup": this.peau(t, 110, 0.55); this.souffle(t, 0.09, 2600, 700, 0.4); break;
      case "parade": this.lame(t, G[10]!, 0.3); this.souffle(t, 0.06, 3600, 2400, 0.2); break;
      case "pas": this.peau(t, 130, 0.22); this.peau(t + 0.16, 116, 0.18); break;
      case "corne": this.osc(N(50), t, 0.7, "sawtooth", 0.09, N(53), this.out, 0.12); this.osc(N(57), t + 0.1, 0.6, "sawtooth", 0.05, N(60), this.out, 0.12); break;
      case "tache": this.souffle(t, 0.13, 900, 240, 0.4); this.osc(190, t, 0.09, "sine", 0.22, 80); break;
      case "sceau": this.peau(t, 92, 0.42); this.lame(t + 0.03, G[6]!, 0.16); break;
      case "fele": this.osc(2300, t, 0.09, "triangle", 0.16, 1500); this.osc(3100, t + 0.05, 0.12, "triangle", 0.12, 1900); this.souffle(t, 0.09, 5200, 3600, 0.16); break;
      case "voile": this.souffle(t, 0.9, 2600, 420, 0.3); this.corde(t + 0.1, G[10]!, 0.16); break;
      case "clochette": this.osc(N(86), t, 0.7, "sine", 0.16); this.osc(N(91), t + 0.05, 0.5, "sine", 0.08); break;
      case "victoire": [5, 7, 9, 10, 12].forEach((k, i) => this.lame(t + i * 0.11, G[k]!, 0.3)); this.peau(t + 0.56, 74, 0.6); this.peau(t + 0.72, 98, 0.5); this.corde(t + 0.56, G[10]!, 0.24); break;
      case "defaite": [8, 6, 4, 3].forEach((k, i) => this.corde(t + i * 0.2, G[k]!, 0.22)); break;
    }
  }
  /** Une corde qui tourne, un tambour loin derrière, un filet de vent. Huit mesures, à trois temps. */
  private start() {
    const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0;
    const ligne = [5, 8, 10, 7, 10, 8, 4, 7, 9, 6, 9, 7, 3, 6, 8, 5, 8, 10, 4, 6, 9, 5, 7, 10], chant: Record<number, number> = { 0: 12, 5: 11, 12: 10, 16: 9, 24: 12, 28: 13, 36: 10, 41: 9 }, beat = 60 / 84 / 2;
    this.timer = setInterval(() => {
      while (this.next < c.currentTime + 0.25) {
        const i = this.step % 48, t = this.next; if (i % 6 !== 5) this.corde(t, G[ligne[i % 24]!]!, i % 6 ? 0.4 : 0.6, this.air); if (i % 12 === 0) this.peau(t, 62, 0.9, this.air); if (i % 12 === 7) this.peau(t, 82, 0.45, this.air); const m = chant[i]; if (m !== undefined) this.lame(t + 0.02, G[m]!, 0.5, this.air); if (i % 24 === 0) this.souffle(t, 5.5, 420, 780, 0.3, this.air, 0.7);
        this.next += beat; this.step++;
      }
    }, 90);
  }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
