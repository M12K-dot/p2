import type { Son } from "./planche";

/**
 * Les bruits du Hangar 6, fabriqués sur place : paume sur le cuir, semelle qui crisse, sifflet, gradins qui tapent
 * du pied. Aucun fichier à télécharger. Bruits et musique se coupent séparément. La musique : une fanfare de
 * gradins, deux grosses caisses, des claquements de mains et un cuivre, à cent vingt-six à la minute.
 */
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export class SixSon {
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
  /** Une hauteur qui glisse, avec ou sans tremblement. */
  private ton(f: number, t: number, l: number, type: OscillatorType, g: number, o: { vers?: number; bus?: AudioNode; monte?: number; roule?: number } = {}) {
    const c = this.ctx!, x = c.createOscillator(), v = c.createGain(); x.type = type; x.frequency.setValueAtTime(f, t); if (o.vers) x.frequency.exponentialRampToValueAtTime(o.vers, t + l);
    if (o.roule) { const m = c.createOscillator(), p = c.createGain(); m.type = "square"; m.frequency.value = o.roule; p.gain.value = f * 0.05; m.connect(p).connect(x.frequency); m.start(t); m.stop(t + l); }
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + (o.monte ?? 0.004)); v.gain.exponentialRampToValueAtTime(0.0001, t + l); x.connect(v).connect(o.bus ?? this.out); x.start(t); x.stop(t + l + 0.03);
  }
  private bruit(t: number, l: number, f: number, g: number, o: { q?: number; vers?: number; monte?: number; bus?: AudioNode } = {}) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.souffle; s.loop = true; b.type = "bandpass"; b.frequency.setValueAtTime(f, t); if (o.vers) b.frequency.exponentialRampToValueAtTime(o.vers, t + l); b.Q.value = o.q ?? 0.8;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + (o.monte ?? 0.002)); v.gain.exponentialRampToValueAtTime(0.0001, t + l); s.connect(b).connect(v).connect(o.bus ?? this.out); s.start(t, (f % 89) / 100); s.stop(t + l + 0.02);
  }
  /** La paume sur le ballon : un coup sourd et une claque. */
  private paume(t: number, g: number, f = 210) { this.ton(f, t, 0.13, "sine", g, { vers: f * 0.36 }); this.bruit(t, 0.045, 1700, g * 0.7, { q: 0.9 }); }
  private main(t: number, g: number, bus?: AudioNode) { for (const k of [0, 0.011, 0.024]) this.bruit(t + k, 0.05, 1450, g, { q: 1.3, bus }); }
  private cuivre(n: number, t: number, l: number, g: number, bus?: AudioNode) { this.ton(N(n), t, l, "sawtooth", g * 0.4, { bus, monte: 0.03 }); this.ton(N(n) * 1.004, t, l, "square", g * 0.16, { bus, monte: 0.03 }); }
  play(nom: Son) {
    if (!this.effects) return; this.wake(); const c = this.ctx; if (!c) return; const t = c.currentTime;
    switch (nom) {
      case "frappe": this.paume(t, 0.75, 240); this.bruit(t + 0.02, 0.16, 900, 0.16, { q: 0.5, vers: 2600 }); break;
      case "passe": this.paume(t, 0.28, 330); break;
      case "rebond": for (const [k, g] of [[0, 0.4], [0.2, 0.22], [0.33, 0.12]] as const) this.ton(150, t + k, 0.1, "sine", g, { vers: 84 }); break;
      case "filet": this.bruit(t, 0.22, 2900, 0.2, { q: 0.5, vers: 1100, monte: 0.02 }); break;
      case "sifflet": this.ton(2450, t, 0.16, "sine", 0.16, { roule: 34, monte: 0.01 }); this.ton(2450, t + 0.21, 0.34, "sine", 0.18, { roule: 34, monte: 0.01 }); break;
      case "rate": this.ton(233, t, 0.15, "triangle", 0.2); this.ton(175, t + 0.14, 0.26, "triangle", 0.2); break;
      case "semelle": this.bruit(t, 0.09, 3300, 0.14, { q: 9, vers: 4700, monte: 0.012 }); this.ton(1750, t, 0.08, "sine", 0.05, { vers: 2500 }); break;
      case "contre": this.paume(t, 0.7, 170); this.paume(t + 0.035, 0.5, 190); this.bruit(t + 0.02, 0.24, 700, 0.18, { q: 0.7, vers: 300 }); break;
      case "ace": this.paume(t, 0.6, 260); this.bruit(t + 0.03, 0.2, 1200, 0.2, { q: 0.6, vers: 5200 }); this.ton(200, t + 0.25, 0.14, "sine", 0.55, { vers: 62 }); break;
      case "vague": [0, 0.08, 0.16, 0.24, 0.32].forEach((k, i) => this.bruit(t + k, 0.24, 620 + i * 260, 0.14, { q: 1, monte: 0.07 })); this.ton(196, t, 0.55, "triangle", 0.16, { vers: 392, monte: 0.1 }); break;
      case "carte": this.bruit(t, 0.07, 4200, 0.16, { q: 0.7, vers: 2100 }); break;
      case "foule": [700, 980, 1320].forEach((f, i) => this.bruit(t + i * 0.03, 0.75, f, 0.12, { q: 0.8, monte: 0.14 })); for (let i = 0; i < 6; i++) this.main(t + 0.12 + i * 0.1, 0.1); break;
      case "plonge": this.bruit(t, 0.34, 1500, 0.24, { q: 0.6, vers: 420, monte: 0.03 }); this.ton(110, t + 0.12, 0.12, "sine", 0.34, { vers: 60 }); break;
      case "tourne": for (let i = 0; i < 4; i++) this.bruit(t + i * 0.075, 0.05, 3100 + (i % 2) * 700, 0.11, { q: 8, monte: 0.008 }); break;
      case "touche": this.bruit(t, 0.022, 2100, 0.2, { q: 1.6 }); break;
      case "compte": this.ton(92, t, 0.2, "sine", 0.6, { vers: 52 }); this.main(t, 0.14); break;
      case "victoire": [67, 67, 71, 74, 74, 79].forEach((n, i) => this.cuivre(n, t + [0, 0.12, 0.24, 0.36, 0.54, 0.66][i]!, i === 5 ? 0.9 : 0.16, 0.3)); for (let i = 0; i < 10; i++) this.main(t + 0.5 + i * 0.09, 0.09); this.bruit(t + 0.45, 1.3, 1050, 0.13, { q: 0.7, monte: 0.3 }); break;
      case "defaite": [67, 65, 62, 59].forEach((n, i) => this.cuivre(n, t + i * 0.22, 0.24, 0.2)); break;
    }
  }
  private joue() {
    const c = this.ctx; if (!c || this.horloge) return; this.quand = c.currentTime + 0.1; this.pas = 0;
    const temps = 60 / 126 / 2, caisse = [1, 0, 0, 1, 0, 0, 1, 0], mains = [0, 0, 1, 0, 0, 1, 0, 1], basse = [43, 43, 43, 46, 41, 41, 48, 46], chant = [67, 0, 0, 70, 0, 72, 70, 0, 65, 0, 0, 67, 0, 0, 62, 0, 67, 0, 70, 0, 74, 72, 0, 70, 72, 0, 70, 0, 67, 0, 0, 0], b = this.bus;
    this.horloge = setInterval(() => {
      while (this.quand < c.currentTime + 0.25) {
        const i = this.pas % 8, mesure = Math.floor(this.pas / 8), t = this.quand, n = chant[this.pas % 32]!;
        if (caisse[i]) this.ton(84, t, 0.22, "sine", 1.1, { vers: 46, bus: b }); if (mains[i]) this.main(t, 0.5, b); if (i % 2 === 0) this.cuivre(basse[mesure % 8]! - 12, t, 0.2, 0.9, b);
        // le cuivre se tait quatre mesures sur douze : la fanfare respire
        if (n && mesure % 12 > 3) this.cuivre(n, t, 0.28, 0.7, b);
        this.quand += temps; this.pas++;
      }
    }, 90);
  }
  private tais() { if (this.horloge) { clearInterval(this.horloge); this.horloge = null; } }
  close() { this.tais(); void this.ctx?.close(); this.ctx = null; }
}
