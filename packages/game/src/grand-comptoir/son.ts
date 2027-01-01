import type { Son } from "./planche";

/**
 * Les bruits du Grand Comptoir, fabriqués sur place : cuivre qui tinte, tampon encreur, marteau, plume, eau.
 * Aucun fichier à télécharger. Bruits et musique se coupent séparément. La musique : une kora de poche sur un
 * balancier de six temps, comme une horloge de salle des comptes.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class ComptoirSon {
  private ctx: AudioContext | null = null; private out!: GainNode; private bus!: GainNode; private souffle!: AudioBuffer; private horloge: ReturnType<typeof setInterval> | null = null; private pas = 0; private quand = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return; const c = (this.ctx = new C());
      this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.bus = c.createGain(); this.bus.gain.value = 0.15; this.bus.connect(c.destination);
      this.souffle = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume(); if (this.music) this.joue(); else this.tais();
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (!music) this.tais(); if (effects || music) this.wake(); }
  private note(f: number, t: number, l: number, type: OscillatorType, g: number, o: { vers?: number; bus?: AudioNode } = {}) { const c = this.ctx!, x = c.createOscillator(), v = c.createGain(); x.type = type; x.frequency.setValueAtTime(f, t); if (o.vers) x.frequency.exponentialRampToValueAtTime(o.vers, t + l); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + l); x.connect(v).connect(o.bus ?? this.out); x.start(t); x.stop(t + l + 0.03); }
  private bruit(t: number, l: number, f: number, g: number, o: { q?: number; vers?: number; monte?: number } = {}) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.souffle; s.loop = true; b.type = "bandpass"; b.frequency.setValueAtTime(f, t); if (o.vers) b.frequency.exponentialRampToValueAtTime(o.vers, t + l); b.Q.value = o.q ?? 0.8; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + (o.monte ?? 0.003)); v.gain.exponentialRampToValueAtTime(0.0001, t + l); s.connect(b).connect(v).connect(this.out); s.start(t, (f % 97) / 100); s.stop(t + l + 0.02); }
  /** Un jeton de cuivre : deux partiels qui ne s'accordent pas. */
  private cuivre(t: number, f: number, g: number) { this.note(f, t, 0.22, "sine", g); this.note(f * 2.76, t, 0.12, "sine", g * 0.5); this.bruit(t, 0.02, 6200, g * 0.6); }
  private corde(t: number, n: number, g: number, bus?: AudioNode) { this.note(N(n), t, 0.7, "triangle", g, { bus }); this.note(N(n) * 2, t, 0.3, "sine", g * 0.4, { bus }); }
  play(nom: Son) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (nom) {
      case "jeton": this.cuivre(t, 1480, 0.2); break;
      case "pluie": [1320, 1560, 1410, 1730, 1500].forEach((f, i) => this.cuivre(t + i * 0.055, f, 0.15)); break;
      case "tampon": this.note(120, t, 0.14, "sine", 0.6, { vers: 52 }); this.bruit(t, 0.07, 700, 0.4); break;
      case "marteau": for (const k of [0, 0.17]) { this.note(190, t + k, 0.11, "triangle", 0.55, { vers: 95 }); this.bruit(t + k, 0.05, 1500, 0.35, { q: 1.6 }); } break;
      case "rate": this.note(196, t, 0.16, "triangle", 0.2); this.note(165, t + 0.15, 0.3, "triangle", 0.2); break;
      case "papier": this.bruit(t, 0.16, 3600, 0.14, { q: 0.5, vers: 5200, monte: 0.04 }); break;
      case "cloche": this.note(660, t, 1.3, "sine", 0.24); this.note(1571, t, 0.8, "sine", 0.1); this.note(2390, t, 0.4, "sine", 0.06); break;
      case "eau": this.bruit(t, 0.8, 420, 0.32, { q: 0.6, vers: 900, monte: 0.25 }); break;
      case "bois": this.note(330, t, 0.07, "triangle", 0.32, { vers: 240 }); this.bruit(t, 0.03, 1100, 0.3, { q: 2 }); break;
      case "verrou": this.bruit(t, 0.03, 2600, 0.4, { q: 3 }); this.bruit(t + 0.09, 0.05, 1500, 0.45, { q: 3 }); this.note(240, t + 0.09, 0.1, "square", 0.08); break;
      case "chute": this.note(300, t, 0.45, "sawtooth", 0.09, { vers: 60 }); [0.1, 0.19, 0.26, 0.31, 0.35].forEach((k, i) => this.cuivre(t + k, 1100 - i * 110, 0.13)); break;
      case "allume": this.bruit(t, 0.35, 5200, 0.24, { q: 0.5, vers: 1500, monte: 0.05 }); this.note(523, t + 0.12, 0.6, "sine", 0.14); break;
      case "monte": [62, 65, 69].forEach((n, i) => this.corde(t + i * 0.07, n, 0.2)); break;
      case "touche": this.bruit(t, 0.025, 2400, 0.2, { q: 1.4 }); break;
      case "compte": this.note(98, t, 0.24, "sine", 0.5, { vers: 70 }); this.bruit(t, 0.04, 900, 0.3); break;
      case "victoire": [62, 65, 69, 74, 77].forEach((n, i) => this.corde(t + i * 0.12, n, 0.28)); [0.62, 0.7, 0.76, 0.85, 0.93].forEach((k, i) => this.cuivre(t + k, 1300 + (i % 3) * 170, 0.14)); this.note(587, t + 0.6, 1.4, "sine", 0.18); break;
      case "defaite": [69, 65, 62, 57].forEach((n, i) => this.corde(t + i * 0.2, n, 0.22)); break;
    }
  }
  private joue() {
    const c = this.ctx; if (!c || this.horloge) return; this.quand = c.currentTime + 0.1; this.pas = 0; const temps = 60 / 104 / 2, basse = [38, 38, 45, 38, 36, 36, 43, 36], chant = [62, 0, 69, 65, 0, 72, 69, 0, 67, 65, 62, 0, 60, 0, 65, 69, 67, 0, 62, 0, 65, 0, 64, 60];
    this.horloge = setInterval(() => {
      while (this.quand < c.currentTime + 0.25) {
        const i = this.pas % 6, mesure = Math.floor(this.pas / 6), t = this.quand, n = chant[this.pas % chant.length]!;
        if (i === 0) this.note(N(basse[mesure % 8]!), t, 0.8, "triangle", 0.75, { bus: this.bus }); if (n && mesure % 16 > 1) this.corde(t, n + (mesure % 8 > 5 ? 5 : 0), 0.42, this.bus); this.note(i % 2 ? 1900 : 1350, t, 0.03, "square", 0.05, { bus: this.bus }); if (i === 3) this.note(N(57), t, 0.4, "triangle", 0.4, { bus: this.bus });
        this.quand += temps; this.pas++;
      }
    }, 90);
  }
  private tais() { if (this.horloge) { clearInterval(this.horloge); this.horloge = null; } }
  close() { this.tais(); void this.ctx?.close(); this.ctx = null; }
}
