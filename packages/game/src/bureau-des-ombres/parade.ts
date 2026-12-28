import { ombres } from "@p2/pedagogy/client";
import { traitSvg } from "./decor";
import { INK as I } from "./encre";
import { suspectSvg } from "./gens";
import { OmbreScene, type Art, type Box } from "./scene";
import type { OmbreEvent, OmbreModel } from "./types";

type World = { suspects: ombres.Suspect[]; struck?: number[]; mine?: 0 | 1 | null; sides?: { wrong: number[] }[]; culprit: number | null };
/** La parade : les suspects debout sous la lumière, la toise derrière eux. La Liste des suspects et La Guerre des détectives. */
export class ParadeScene extends OmbreScene {
  protected at = new Map<number, { x: number; y: number; r: number }>();
  private get w() { return this.m.world as World; }
  protected override teamed() { return this.m.mode === "la-guerre-des-detectives"; }
  protected override ground() { return I.brouillard; }
  private key(s: ombres.Suspect) { return `sus-${s.who}-${s.t.join("")}`; }
  protected art(): Art { return { ...Object.fromEntries(this.w.suspects.map((s) => [this.key(s), suspectSvg(s.who, s.t)])), ...Object.fromEntries(ombres.TRAITS.flatMap((_, t) => [0, 1, 2].map((v) => [`trait-${t}-${v}`, traitSvg(t, v)]))) }; }
  private cells(n: number): Box[] {
    const top = 8, H = this.H - top - 6 - this.foot(), W = this.W - 12; let best = { s: 0, c: 1 };
    for (let c = 2; c <= n; c++) { const rows = Math.ceil(n / c), s = Math.min(W / c / 124, H / rows / 160); if (s > best.s) best = { s, c }; }
    const rows = Math.ceil(n / best.c), h = H / rows; return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / best.c), inRow = Math.min(best.c, n - r * best.c), w = Math.min(W / best.c, best.s * 150); return { x: this.W / 2 + ((i % best.c) - inRow / 2) * w, y: top + r * h, w, h }; });
  }
  /** Place gardée au pied pour les autres enquêteurs. */
  protected foot() { return 0; }
  protected draw() {
    const w = this.w, pick = this.m.pick as { strike?: number[]; memo?: { v: number[] }; arrest?: number; accuse?: number } | null, target = pick?.arrest ?? pick?.accuse, cells = this.cells(w.suspects.length), struck = new Set(pick?.strike ?? pick?.memo?.v ?? w.struck ?? []), gone = new Set(w.mine === null || w.mine === undefined ? [] : w.sides?.[w.mine]?.wrong ?? []);
    this.room({ alpha: 0.5, light: I.pale }); for (const y of new Set(cells.map((c) => c.y))) for (let k = 0; k < 4; k++) this.line(0, y + 14 + k * (cells[0]!.h / 5), this.W, y + 14 + k * (cells[0]!.h / 5), I.brume, 1, 0.45);
    this.at.clear();
    w.suspects.forEach((s, i) => {
      const c = cells[i]!, u = Math.min((c.w - 2) / 122, (c.h - 16) / 150), x = c.x + c.w / 2, y = c.y + c.h - 14, out = struck.has(i) || gone.has(i), aim = target === i; this.at.set(s.who, { x, y: y - 75 * u, r: 62 * u });
      if (aim || (w.culprit === i && this.m.mode !== "la-guerre-des-detectives")) this.spot(x, y - 78 * u, 62 * u, 20);
      const im = this.img(this.key(s), x, y, u, 0.5, 1).setDepth(100); if (out) { im.setAlpha(0.22); this.img("croix", x, y - 78 * u, u * 1.15).setDepth(120).setAngle((s.who * 13) % 9); }
      this.plate(x, c.y + c.h - 8, this.m.words.names[s.who] ?? "", { size: this.big ? 13 : 10, max: c.w - 3, bg: aim ? I.lampe : I.noir, fg: aim ? I.noir : out ? I.brume : I.pale }).setDepth(130);
      if (this.m.mode === "la-guerre-des-detectives") { if (!gone.has(i)) this.hot(c, { arrest: i }); } else this.hot(c, { toggle: i });
    });
    for (const p of this.m.picks) { const a = (p.choice as { arrest?: number }).arrest, s = a === undefined ? null : w.suspects[a]; const q = s && this.at.get(s.who); if (q) this.person(this.m.seats[p.seat]!, q.x + q.r * 0.7, q.y + q.r, q.r * 0.8).setDepth(200); }
  }
  protected override after() { const p = this.m.pick as { strike?: number[]; memo?: unknown } | null; return p?.strike ? { strike: p.strike } : p?.memo ? { memo: p.memo } : null; }
  protected async tell(ev: OmbreEvent[], _next: OmbreModel) {
    void _next; const W = this.W, H = this.H, words = this.m.words;
    for (const e of ev) {
      if (e.k === "indice" || e.k === "ecoute" || e.k === "souffle") await this.show(`trait-${e.t}-${e.n}`, `${e.s === undefined || e.s === this.m.me ? "" : `${this.m.seats[e.s]!.short}, `}${words.traits[e.t!]!}`, { stamp: e.x === "est", ms: 760 });
      if (e.k === "piste-froide" || e.k === "mandat-refuse" || e.k === "ecoute-vide" || e.k === "deja-su" || e.k === "accusation-perdue" || e.k === "souffle-vide") { if (e.s === this.m.me) { this.o.sound("faux"); this.say(W / 2, H * 0.5, "…", { bg: I.noir, fg: I.pale, size: 22 }); await this.wait(420); } }
      if (e.k === "ecoute-sentie") { this.o.sound("murmure"); await this.wait(200); }
      if (e.k === "relache" || e.k === "arrete") { const q = this.at.get(e.n!); if (q) { await this.only(q.x, q.y, q.r * 1.2); this.o.sound("marteau"); const st = this.img(e.k === "arrete" ? "tampon" : "croix", q.x, q.y, (q.r * 1.7) / 80).setDepth(900).setAngle(-10), z = st.scale; st.setScale(z * 2); await this.move(st, { scale: z }, 160, "Quad.easeIn"); this.shake(6); this.say(q.x, q.y - q.r, words.agencies[e.t! as 0 | 1], { bg: e.t ? "#3a4a70" : I.sang, fg: I.pale }); await this.wait(820); } }
      if (e.k === "coupable" && !ev.some((x) => x.k === "arrete")) { const q = this.at.get(e.n!); if (q) { await this.lightning(); await this.only(q.x, q.y, q.r * 1.25); this.say(q.x, q.y + q.r, words.names[e.n!]!, { size: 18, bg: I.rouge, fg: I.pale }); await this.wait(1150); } }
    }
    await this.wait(260);
  }
}
