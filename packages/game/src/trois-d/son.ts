/**
 * Une petite machine à sons, commune aux univers : notes, souffles, chocs, et l'écho du lieu. Tout est fabriqué sur
 * place, rien à télécharger. Chaque univers garde son timbre : il en hérite, écrit ses bruits dans `joue` et sa boucle
 * dans `musique`. Bruits et musique se coupent séparément. Aucun import de Three.js.
 */
export type Note = [freq: number, at: number, len: number, gain?: number];
/** Fréquence d'une note MIDI : 69 est le la. */
export const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

export abstract class Synthe<Son extends string> {
  protected ctx: AudioContext | null = null; protected out!: GainNode; protected band!: GainNode; private noise!: AudioBuffer; private echo: GainNode | null = null; private timer: ReturnType<typeof setInterval> | null = null; private step = 0; private next = 0;
  constructor(public effects: boolean, public music: boolean) {}
  /** Les bruits de l'univers. `t` : maintenant. */
  protected abstract joue(son: Son, t: number): void;
  /** Durée d'un pas de la boucle, en secondes, et ce qu'on y joue ; `i` compte les pas. */
  protected abstract readonly pas: number; protected abstract musique(i: number, t: number): void;
  /** Écho du lieu : durée en secondes, part. Un gymnase : 1,6 et 0,2. */ protected lieu: [secondes: number, part: number] = [0, 0];
  /** À appeler depuis un geste : les navigateurs refusent le son avant. */
  wake() {
    if (!this.effects && !this.music) return;
    if (!this.ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
      const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = 0.5; this.out.connect(c.destination); this.band = c.createGain(); this.band.gain.value = 0.16; this.band.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.pose();
    }
    void this.ctx.resume(); if (this.music) this.start(); else this.stop();
  }
  /** Change de lieu : l'écho suit. */
  ecoute(secondes: number, part: number) { this.lieu = [secondes, part]; if (this.ctx) this.pose(); }
  private pose() {
    const c = this.ctx!, [s, k] = this.lieu; if (this.echo) { this.out.disconnect(this.echo); this.echo.disconnect(); this.echo = null; } if (!k || !c.createConvolver) return;
    const b = c.createBuffer(2, Math.ceil(c.sampleRate * s), c.sampleRate); for (let q = 0; q < 2; q++) { const d = b.getChannelData(q); let m = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; m += ((Math.random() * 2 - 1) - m) * (0.75 - 0.6 * t); d[i] = m * (1 - t) ** 3.2; } }
    const v = c.createConvolver(), g = (this.echo = c.createGain()); v.buffer = b; g.gain.value = k; this.out.connect(g); g.connect(v); v.connect(c.destination);
  }
  set(effects: boolean, music: boolean) { this.effects = effects; this.music = music; if (music) this.wake(); else this.stop(); if (effects) this.wake(); }
  play(son: Son) { if (!this.effects) return; this.wake(); if (this.ctx) this.joue(son, this.ctx.currentTime); }
  /** Une note de `f` hertz, qui glisse vers `to`. */
  protected tone(f: number, at: number, len: number, type: OscillatorType, g: number, to?: number, bus: AudioNode = this.out) { const c = this.ctx!, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(v).connect(bus); o.start(at); o.stop(at + len + 0.03); }
  /** Un souffle filtré : papier, vapeur, pas, poussière. */
  protected hiss(at: number, len: number, f: number, q: number, g: number, type: BiquadFilterType = "bandpass", bus: AudioNode = this.out) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b).connect(v).connect(bus); s.start(at, (f * 7) % 0.6); s.stop(at + len + 0.02); }
  protected vibes(notes: Note[]) { const t = this.ctx!.currentTime; for (const [f, at, len, g = 0.22] of notes) { this.tone(f, t + at, len, "sine", g); this.tone(f * 4, t + at, len * 0.3, "sine", g * 0.18); } }

  // ───── chocs tout prêts : la même force partout, la matière change d'un univers à l'autre ─────
  /** Coup sourd. `grave` : plus bas, plus lourd. */
  protected coup(t: number, grave = 150, force = 0.9) { this.tone(grave, t, 0.34, "sine", force, grave * 0.25); this.hiss(t, 0.16, 1100, 0.5, 0.75 * force); this.hiss(t + 0.02, 0.3, 260, 0.8, 0.5 * force); }
  /** Métal frappé : des partiels qui ne s'accordent pas. */
  protected metal(t: number, base = 412, force = 1) { for (const [k, g] of [[1, 0.16], [1.667, 0.11], [2.743, 0.08], [4.235, 0.05], [6.335, 0.03]] as const) { const f = base * k; this.tone(f * (0.96 + Math.random() * 0.08), t, 0.5 + 90 / f, "sine", g * force); } this.hiss(t, 0.05, 3400, 0.7, 0.4 * force); }
  /** Bois qu'on frappe ou qu'on pose. */
  protected bois(t: number, base = 210, force = 0.5) { this.tone(base, t, 0.09, "triangle", force, base * 0.7); this.tone(base * 2.7, t, 0.04, "sine", force * 0.4); this.hiss(t, 0.03, 1500, 0.8, force * 0.5); }
  /** Verre, cristal, glace. */
  protected verre(t: number, base = 1900, force = 0.16) { for (let i = 0; i < 5; i++) this.tone(base * (1 + i * 0.37 + Math.random() * 0.05), t + i * 0.012, 0.5 - i * 0.06, "sine", force / (1 + i * 0.6)); this.hiss(t, 0.07, 6500, 0.8, force); }
  protected explosion(t: number, force = 1) { this.tone(110, t, 0.95, "sine", force, 24); this.hiss(t, 0.9, 420, 0.4, 0.95 * force, "lowpass"); this.hiss(t, 0.22, 2600, 0.5, 0.5 * force); for (let i = 0; i < 6; i++) this.hiss(t + 0.16 + i * 0.09, 0.06, 1800 + i * 400, 2, 0.16 * force); }
  /** Le temps ralentit. */
  protected plonge(t: number) { this.tone(92, t, 0.55, "sine", 0.55, 34); this.hiss(t, 0.5, 340, 1.4, 0.2); }
  /** Quelque chose passe vite. */
  protected file(t: number, f = 900, force = 0.3) { this.hiss(t, 0.16, f, 1.4, force); this.hiss(t + 0.07, 0.18, f * 0.6, 1.2, force * 0.8); }

  private start() { const c = this.ctx; if (!c || this.timer) return; this.next = c.currentTime + 0.1; this.step = 0; this.timer = setInterval(() => { while (this.next < c.currentTime + 0.25) { this.musique(this.step++, this.next); this.next += this.pas; } }, 90); }
  private stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }
  close() { this.stop(); void this.ctx?.close(); this.ctx = null; }
}
