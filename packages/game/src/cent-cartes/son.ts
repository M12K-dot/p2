import type { Son } from "./trame";

/**
 * Les bruits des Cent Cartes, fabriqués sur place : un balafon de bois, un tambour de peau, des perles qu'on
 * secoue. Aucun fichier à télécharger. Bruits et musique se coupent séparément. La musique : quatre lames de
 * balafon qui se répondent sur un battement de main, à trois temps contre deux.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class CartesSon {
  private ctx: AudioContext | null = null; private out!: GainNode; private bus!: GainNode; private souffle!: AudioBuffer; private horloge: ReturnType<typeof setInterval> | null = null; private pas = 0; private quand = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; const c = (this.ctx = new C());
      this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.bus = c.createGain(); this.bus.gain.value = 0.13; this.bus.connect(c.destination);
      this.souffle = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.joue(); else this.tais();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (!music) this.tais(); if (effects || music) this.wake(); }
  /** La musique se tait pendant que Tala lit : sa voix passe avant. */
  baisse(oui: boolean) { if (this.ctx) this.bus.gain.setTargetAtTime(oui ? 0.02 : 0.13, this.ctx.currentTime, 0.1); }
  private note(f: number, t: number, l: number, type: OscillatorType, g: number, o: { vers?: number; bus?: AudioNode } = {}) { const c = this.ctx!, x = c.createOscillator(), v = c.createGain(); x.type = type; x.frequency.setValueAtTime(f, t); if (o.vers) x.frequency.exponentialRampToValueAtTime(o.vers, t + l); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.003); v.gain.exponentialRampToValueAtTime(0.0001, t + l); x.connect(v).connect(o.bus ?? this.out); x.start(t); x.stop(t + l + 0.03); }
  private bruit(t: number, l: number, f: number, g: number, o: { q?: number; vers?: number; monte?: number; bus?: AudioNode } = {}) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.souffle; s.loop = true; b.type = "bandpass"; b.frequency.setValueAtTime(f, t); if (o.vers) b.frequency.exponentialRampToValueAtTime(o.vers, t + l); b.Q.value = o.q ?? 0.8; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + (o.monte ?? 0.003)); v.gain.exponentialRampToValueAtTime(0.0001, t + l); s.connect(b).connect(v).connect(o.bus ?? this.out); s.start(t, (f % 97) / 100); s.stop(t + l + 0.02); }
  /** Une lame de bois sur sa calebasse : la note, son quatrième partiel, et le bourdon de la membrane. */
  private lame(n: number, t: number, g: number, bus?: AudioNode) { this.note(N(n), t, 0.34, "sine", g, { bus }); this.note(N(n) * 3.95, t, 0.07, "sine", g * 0.4, { bus }); this.note(N(n) * 1.006, t, 0.2, "sawtooth", g * 0.07, { bus }); this.bruit(t, 0.012, 2600, g * 0.35, { q: 1.5, bus }); }
  private peau(t: number, f: number, g: number, bus?: AudioNode) { this.note(f, t, 0.2, "sine", g, { vers: f * 0.55, bus }); this.bruit(t, 0.03, f * 9, g * 0.35, { q: 0.9, bus }); }
  private grains(t: number, l: number, g: number, bus?: AudioNode) { for (let i = 0; i < 7; i++) this.bruit(t + (l * i) / 7 + (i % 3) * 0.006, 0.02, 5200 + (i % 4) * 700, g * (0.6 + (i % 3) * 0.25), { q: 3, bus }); }
  play(nom: Son) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (nom) {
      case "touche": this.lame(79, t, 0.13); break;
      case "carte": this.bruit(t, 0.07, 3200, 0.3, { q: 0.7, vers: 1500 }); break;
      case "retourne": this.bruit(t, 0.1, 1700, 0.28, { q: 0.7, vers: 4200, monte: 0.03 }); this.lame(67, t + 0.08, 0.14); break;
      case "pose": this.peau(t, 180, 0.4); this.lame(74, t + 0.03, 0.2); break;
      case "juste": this.lame(72, t, 0.26); this.lame(79, t + 0.09, 0.28); break;
      case "rate": this.lame(55, t, 0.2); this.lame(53, t + 0.16, 0.18); break;
      case "vole": this.bruit(t, 0.24, 1200, 0.2, { q: 0.6, vers: 4800, monte: 0.07 }); break;
      case "perles": this.grains(t, 0.3, 0.22); break;
      case "tambour": this.peau(t, 130, 0.7); this.peau(t + 0.16, 180, 0.45); break;
      case "lampe": this.lame(84, t, 0.2); this.lame(88, t + 0.06, 0.14); break;
      case "fil": [67, 71, 74, 79].forEach((n, i) => this.lame(n, t + i * 0.045, 0.16)); break;
      case "marche": this.lame(69 + (Math.floor(t * 7) % 3) * 2, t, 0.24); this.peau(t, 210, 0.2); break;
      case "coup": this.peau(t, 220, 0.6); this.bruit(t, 0.05, 2200, 0.4, { q: 0.8 }); break;
      case "couronne": [72, 76, 79, 84].forEach((n, i) => this.lame(n, t + i * 0.08, 0.26)); break;
      case "gong": this.note(196, t, 1.5, "sine", 0.34); this.note(196 * 2.4, t, 0.9, "sine", 0.12); this.note(196 * 3.9, t, 0.5, "sine", 0.06); break;
      case "compte": this.peau(t, 150, 0.55); break;
      case "victoire": [67, 71, 74, 79, 83, 86].forEach((n, i) => this.lame(n, t + i * 0.1, 0.3)); this.grains(t + 0.6, 0.6, 0.2); this.peau(t + 0.6, 130, 0.5); break;
      case "defaite": [74, 71, 67, 62].forEach((n, i) => this.lame(n, t + i * 0.19, 0.24)); break;
    }
  }
  private joue() {
    const c = this.ctx; if (!c || this.horloge) return; this.quand = c.currentTime + 0.1; this.pas = 0; const temps = 60 / 116 / 3, haut = [79, 0, 76, 0, 74, 0, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 0, 76, 0], bas = [55, 0, 0, 62, 0, 0, 59, 0, 0, 62, 0, 0];
    this.horloge = setInterval(() => {
      while (this.quand < c.currentTime + 0.25) {
        const i = this.pas % 24, tour = Math.floor(this.pas / 24), t = this.quand, k = [0, 0, 5, 0, 7, 5, 0, 0][tour % 8]!; if (haut[i] && tour % 4 !== 3) this.lame(haut[i]! + k - (i % 8 === 6 && tour % 2 ? 3 : 0), t, 0.5, this.bus); if (bas[i % 12]) this.lame(bas[i % 12]! + k, t, 0.55, this.bus);
        if (i % 6 === 0) this.peau(t, 120, 0.7, this.bus); if (i % 12 === 9) this.peau(t, 200, 0.45, this.bus); if (i % 3 === 0) this.bruit(t, 0.03, 6000, 0.25, { q: 2, bus: this.bus }); this.quand += temps; this.pas++;
      }
    }, 90);
  }
  private tais() { if (this.horloge) { clearInterval(this.horloge); this.horloge = null; } }
  close() { this.tais(); void this.ctx?.close(); this.ctx = null; }
}
