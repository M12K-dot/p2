import type { VoileView } from "@p2/pedagogy";
import { E, aplat, brume, casePointue, corps, courbe, degrade, estampe, filet, hex, lanterne, main, mont, parasol, poser, rond, sapin, svg, tour, trait } from "./encre";
import type { Pose } from "./personnages";
import { EpreuveScene, echarpe, type Art, type Img } from "./scene";
import type { SceneEvent } from "./types";

type Kind = VoileView["things"][number]["kind"];
/** Les neuf choses de la cour, dans un cadre de 120 sur 130, posées sur la ligne 122. */
const CHOSES: Record<Kind, string> = {
  lanterne: estampe("M38 122L46 104H74L82 122Z", "#a99a86", 3.2) + estampe("M52 104V74H68V104Z", "#b9ab95", 3.2) + estampe("M36 74H84V44H36Z", "#c9bda6", 3.2) + aplat("M46 70V50H74V70Z", "#ffd277") + filet("M60 50V70M46 60H74", 2.4, E.brun) + estampe("M22 46C38 40 46 28 52 18H68C74 28 82 40 98 46C76 42 44 42 22 46Z", "#8b8375", 3.2) + estampe(rond(60, 13, 7, 7), "#8b8375", 2.8),
  tambour: filet("M34 122L46 84M86 122L74 84M40 104H80", 5, E.brun) + estampe("M20 34C14 56 16 78 24 92H96C104 78 106 56 100 34Z", E.braise, 3.4) + estampe(rond(60, 34, 41, 14, 4), E.papier, 3.4) + filet("M22 50L32 90M42 54L48 92M60 56V92M78 54L72 92M98 50L88 90", 2.4, E.papier) + aplat(rond(60, 34, 12, 4), E.kaki),
  heron: filet("M56 122V90M66 122V88M50 122H58M62 122H70", 3.4) + estampe(courbe([[28, 74], [40, 58], [60, 54], [78, 62], [92, 82], [74, 88], [52, 92], [34, 88]]), E.blanc, 3.2) + aplat(courbe([[60, 62], [80, 66], [94, 84], [72, 86], [56, 78]]), "#6f8fa8") + trait([[38, 66], [30, 50], [42, 38], [36, 22]], 10, E.encre, { a: 1, b: 0.9 }) + trait([[38, 66], [30, 50], [42, 38], [36, 22]], 5.500, E.blanc, { a: 1, b: 0.9 }) + estampe(rond(35, 18, 9, 7), E.blanc, 3) + estampe("M28 17L6 22L28 23Z", E.kaki, 2.4) + filet("M42 14C50 10 56 12 60 18", 3, E.encre) + aplat(rond(33, 17, 1.8, 1.8), E.encre),
  jarre: estampe("M44 22H76C78 29 76 35 74 38C98 48 104 72 97 96C93 110 84 120 76 122H44C36 120 27 110 23 96C16 72 22 48 46 38C44 35 42 29 44 22Z", "#b5653a", 3.4) + aplat("M22 78C44 88 76 88 98 78L97 94C76 102 44 102 23 94Z", E.papier) + filet("M28 86L38 94L48 86L58 94L68 86L78 94L90 85", 3, E.brun) + aplat("M36 54C30 64 29 74 31 82C36 72 36 62 42 52Z", E.kaki, 0.7) + filet("M44 31H76", 2.6),
  statue: estampe("M30 122V108H90V122Z", "#8b8375", 3.2) + estampe(courbe([[40, 108], [38, 84], [44, 66], [40, 44], [46, 22], [60, 14], [74, 22], [80, 44], [76, 66], [82, 84], [80, 108]]), "#a99a86", 3.4) + filet("M50 40H56M64 40H70M52 54C56 59 64 59 68 54M60 42V49M46 74C54 80 66 80 74 74M48 90H72M60 78V104", 3, E.encre) + aplat("M46 24C52 18 68 18 74 24L72 30H48Z", E.mousse),
  arbre: corps(svg(1, 1, parasol(56, 122, 112, E.mousse, 6))),
  "cerf-volant": filet("M60 122C48 104 74 96 62 74", 2.6) + estampe("M60 6L96 40L60 84L24 40Z", E.kaki, 3.4) + aplat("M60 6L96 40H60ZM24 40H60V84Z", E.papier) + filet("M60 6V84M24 40H96M60 6L96 40L60 84L24 40Z", 3) + estampe("M54 98L66 92L68 102ZM58 114L70 110L70 119Z", E.braise, 2.2),
  puits: filet("M30 90V34M90 90V34", 6, E.brun) + estampe("M16 38L60 10L104 38C80 33 40 33 16 38Z", E.bois, 3.2) + filet("M34 50H86M60 50V74", 3.6, E.brun) + estampe("M50 72H70L67 88H53Z", E.kaki, 2.8) + estampe("M22 88H98V122H22Z", "#a99a86", 3.4) + filet("M22 104H98M42 88V104M64 88V104M84 88V104M32 104V122M54 104V122M76 104V122", 2.4, E.encre, 0.65),
  pont: aplat(rond(60, 112, 54, 11), "#8fc6d6") + filet(rond(60, 112, 54, 11), 3) + estampe("M6 104C24 60 96 60 114 104H98C84 78 36 78 22 104Z", E.braise, 3.4) + filet("M10 90C28 42 92 42 110 90M24 72V88M42 58V76M60 54V72M78 58V76M96 72V88", 4, E.brun),
};
const CIEL = [["#3b3358", "#8f6f9c", "#f0a57c"], ["#2b2f52", "#5f5f94", "#d98ba0"], ["#26304d", "#4f5f8a", "#a88fc0"], ["#2a2745", "#6a5a92", "#e0a0a0"], ["#22304a", "#465a80", "#8fa8c0"]] as const;

/** Voile d'Illusion : une cour au crépuscule, six choses, et une nappe de brume violette sur celle qui n'existe pas. */
export class CourScene extends EpreuveScene {
  private get w() { return this.m.world as VoileView; }
  protected override poses(): Pose[] { return ["debout"]; }
  protected override ambiance() { return String((this.w.scene - 1) % CIEL.length); }
  protected override art(): Art {
    return { ...Object.fromEntries(Object.entries(CHOSES).map(([k, b]) => [`chose-${k}`, svg(120, 130, b)])), oeil: svg(52, 34, estampe(courbe([[3, 17], [14, 6], [27, 3], [40, 8], [49, 17], [39, 27], [25, 30], [12, 26]]), E.blanc, 3) + aplat(rond(26, 17, 8, 8, 2), E.encre) + aplat(rond(29, 14, 2.5, 2.5), E.blanc)), "oeil-clos": svg(52, 34, filet("M4 14C16 26 36 26 48 14M12 22L8 28M26 24V31M40 22L44 28", 3.4, E.papier, 0.8)), voile: svg(150, 90, brume(8, 38, 132, 17, "#b9a6d8", 0.62) + brume(24, 64, 104, 12, "#d8c8ee", 0.5)), dechire: svg(120, 130, filet("M60 4L52 34L68 52L50 78L64 98L56 126", 6, E.blanc) + filet("M60 4L52 34L68 52L50 78L64 98L56 126", 2.4, E.lilas)) };
  }
  private chose(i: number) { const big = this.large, col = i % 3, row = Math.floor(i / 3); return { x: this.W * (0.5 + (col - 1) * (big ? 0.27 : 0.315)) + (row ? 0 : (col - 1) * -this.W * 0.02), y: this.H * (row ? (big ? 0.84 : 0.85) : big ? 0.52 : 0.5), h: this.H * (row ? 0.27 : 0.24) }; }
  protected fond(): string {
    const { W, H } = this, k = (this.w.scene - 1) % CIEL.length, sky = CIEL[k]!, r = main(60 + k), big = this.large; let b = `<rect width="${W}" height="${H}" fill="url(#c)"/>` + aplat(rond(W * (0.2 + k * 0.16), H * 0.12, big ? 32 : 18, big ? 32 : 18), "#ffe7c2", 0.95); for (let i = 0; i < 20; i++) b += aplat(rond(r() * W, r() * H * 0.12, 1.4, 1.4), E.papier, 0.8);
    b += mont(W, H * 0.2, H * 0.08, 14 + k, H, "#6a6390", { trait: 2, n: 6 }) + brume(W * 0.55, H * 0.19, W * 0.34, big ? 12 : 7, "#d8c8ee", 0.55) + tour(W * 0.12, H * 0.31, big ? 0.6 : 0.33, 3, { feu: true }) + tour(W * 0.9, H * 0.3, big ? 0.46 : 0.26, 2, { feu: true });
    for (let i = 0; i < W / 34; i++) b += i % 3 ? sapin(i * 36 + r() * 14, H * 0.32, (big ? 74 : 40) * (0.7 + r() * 0.5), "#2f3f5f") : parasol(i * 36, H * 0.325, big ? 76 : 40, "#4a5a7c", i, 2.4);
    // le mur, deux pavillons, puis les dalles
    b += estampe(`M-10 ${H * 0.31}H${W + 10}V${H * 0.385}H-10Z`, "#cdb490", 3.4) + estampe(`M-10 ${H * 0.315}V${H * 0.29}H${W + 10}V${H * 0.315}Z`, E.brun, 3) + [0.345, 0.655].map((x) => casePointue(W * x, H * 0.387, big ? 1.25 : 0.62, { feu: true, toit: "#6d4f86", mur: E.lin })).join("");
    b += aplat(`M0 ${H * 0.384}H${W}V${H}H0Z`, "url(#s)") + filet(`M0 ${H * 0.384}H${W}`, 3.4); for (let i = 1; i < 7; i++) { const y = H * (0.384 + 0.616 * Math.pow(i / 7, 1.35)); b += filet(`M0 ${y}H${W}`, 2, "#5a4a6c", 0.35); } for (let i = -7; i <= 7; i++) b += filet(`M${W / 2 + i * W * 0.075} ${H * 0.384}L${W / 2 + i * W * 0.17} ${H}`, 2, "#5a4a6c", 0.3);
    for (const [x, s] of [[0.03, 1], [0.97, 1]] as const) b += poser(W * x - (big ? 20 : 12), H * 0.4, corps(lanterne(true)), { s: (big ? 1.3 : 0.8) * s });
    return svg(W, H, b, { defs: degrade("c", [[0, sky[0]], [0.2, sky[1]], [0.36, sky[2]]]) + degrade("s", [[0, "#a994b4"], [1, "#d9c3b6"]]) });
  }
  protected draw() {
    const w = this.w, big = this.large, mine = w.mine ?? 0, pick = this.m.pick as { examine?: number; designe?: number } | null, on = pick?.examine ?? pick?.designe, t = w.teams[mine]!;
    for (let k = 0; k < 3; k++) this.img(w.sights > k ? "oeil" : "oeil-clos", (big ? 36 : 24) + k * (big ? 58 : 36), big ? 30 : 20, big ? 1 : 0.62).setDepth(820);
    for (let k = 0; k < w.scenes; k++) this.img(k < w.scene - 1 || t.done ? "lanterne-oui" : "lanterne-non", this.W - (big ? 28 : 18) - (w.scenes - 1 - k) * (big ? 38 : 24), big ? 36 : 24, big ? 0.9 : 0.56).setDepth(820);
    w.things.forEach((q, i) => {
      const p = this.chose(i), s = p.h / 130, sure = q.known === "vraie", fake = q.known === "fausse"; this.ombre(p.x, p.y - 4, p.h * 0.72).setDepth(p.y - 1); const f = this.img(`chose-${q.kind}`, p.x, p.y, s, 0.5, 124 / 130).setDepth(p.y).setData("chose", i);
      if (fake) { f.setAlpha(0.55).setTint(0xb9a6d8); const g = this.img(`chose-${q.kind}`, p.x + 7, p.y, s, 0.5, 124 / 130).setDepth(p.y - 0.5).setAlpha(0.45).setTint(0x8f82b5); this.flotte([f, g], { x: -9, ms: 520 }); }
      // tant qu'on ne sait pas, le voile traîne sur tout
      if (!sure) { const v = this.img("voile", p.x, p.y - p.h * 0.2, s * 1.05).setDepth(p.y + 1).setAlpha(fake ? 0.95 : 0.6); this.flotte(v, { x: i % 2 ? 9 : -9, ms: 2100 + i * 160 }); }
      if (sure) this.img("sceau", p.x + p.h * 0.36, p.y - p.h * 0.16, (big ? 50 : 30) / 64).setDepth(809).setAngle(-9); else if (q.doubt) this.plaque(p.x + p.h * 0.38, p.y - p.h * 0.7, "?", { size: big ? 22 : 15, titre: true, bg: "#d8c8ee" });
      this.plaque(p.x, p.y + (big ? 17 : 10), this.sujet(q.subject), { size: big ? 15.5 : 12, bg: on === i ? E.kaki : sure ? "#cfe1bb" : E.papier, max: this.W * 0.27 }); if (!sure) this.touche(p.x, p.y - p.h * 0.42, this.W * 0.27, p.h * 1.1, fake ? { designe: i } : { examine: i });
      if (on === i) { this.entoure(p.x, p.y - p.h * 0.46, p.h * 0.98, 1.05); if (pick?.designe !== undefined) this.img("oeil", p.x, p.y - p.h * 1.02, big ? 1 : 0.65).setDepth(811); }
      this.m.picks.filter((x) => { const c = x.choice as { examine?: number; designe?: number }; return (c.examine ?? c.designe) === i; }).forEach((x, k) => { const z = this.seat(x.seat); if (z) this.tete(z, p.x - p.h * 0.44, p.y - p.h * 0.2 - k * (big ? 36 : 22), big ? 40 : 26).setDepth(812); });
    });
    // les autres équipes : leur nombre de scènes percées
    w.teams.forEach((x, k) => { if (k === mine) return; const j = k > mine ? k - 1 : k, px = this.W / 2 + (j - (w.teams.length - 2) / 2) * (big ? 46 : 28); if (Math.abs(px - this.W / 2) > this.W * 0.2) return; const g = this.add.graphics({ x: px, y: big ? 40 : 27 }).setDepth(815); g.fillStyle(hex(E.encre)).fillRect(-1.2, -24, 2.5, 24).fillStyle(hex(x.out ? "#7d8a86" : echarpe(k))).fillTriangle(1, -24, 17, -18, 1, -11).lineStyle(1.6, hex(E.encre)).strokeTriangle(1, -24, 17, -18, 1, -11); this.texte(px + 8, big ? 50 : 35, String(x.scene), big ? 13 : 11, { c: E.papier }).setDepth(816); });
  }
  private fig(i?: number) { return this.children.list.find((x) => (x as Img).getData?.("chose") === i && i !== undefined) as Img | undefined; }
  protected async tell(ev: SceneEvent[]) {
    const mine = this.w.mine ?? 0, big = this.large;
    for (const e of ev.filter((x) => (x.s !== undefined ? Math.floor(x.s / 3) === mine : x.t === mine && ["clair", "aveugle"].includes(x.k)))) {
      if (e.k === "clair") { this.o.sound("victoire"); this.eclair("#ffe7c2", 0.7); await this.wait(500); continue; } if (e.k === "aveugle") { this.o.sound("gong"); this.eclair("#3b3358", 0.8); await this.wait(600); continue; }
      const i = e.t ?? 0, p = this.chose(i), f = this.fig(i), s = this.seat(e.s), face = s ? this.tete(s, p.x - p.h * 0.62, p.y - p.h * 0.3, big ? 62 : 38).setDepth(860) : null; if (face) { face.setAlpha(0); await this.move(face, { alpha: 1, x: p.x - p.h * 0.46 }, 180); }
      if (e.k === "solide") { this.o.sound("bois"); if (f) { await this.move(f, { y: p.y - 9 }, 110); await this.move(f, { y: p.y }, 130, "Bounce.easeOut"); } await this.tampon(p.x + p.h * 0.34, p.y - p.h * 0.2, true, big ? 56 : 34); await this.wait(260); }
      else if (e.k === "vacille") { this.o.sound("voile"); if (f) { f.setTint(0xb9a6d8); for (let k = 0; k < 3; k++) { await this.move(f, { x: p.x + 9, alpha: 0.35 }, 110); await this.move(f, { x: p.x - 9, alpha: 0.75 }, 110); } } this.monte(p.x, p.y - p.h, "!", { bg: "#d8c8ee", size: big ? 28 : 20 }); await this.wait(420); }
      else if (e.k === "trouble") { this.o.sound("rate"); const v = this.img("voile", p.x, p.y - p.h * 0.45, (p.h / 130) * 1.2).setDepth(850).setAlpha(0); await this.move(v, { alpha: 1 }, 260); this.monte(p.x, p.y - p.h, "?", { bg: "#d8c8ee", size: big ? 24 : 18 }); await this.wait(360); }
      else if (e.k === "dechire") { this.o.sound("souffle"); const d = this.img("dechire", p.x, p.y, p.h / 130, 0.5, 124 / 130).setDepth(860); this.o.sound("coup"); this.secoue(7); await this.wait(180); if (f) void this.move(f, { alpha: 0, scale: f.scale * 1.3 }, 320); void this.move(this.children.list.filter((x) => (x as Img).texture?.key === "voile"), { alpha: 0 }, 420); await this.move(d, { scaleX: d.scaleX * 3.2, alpha: 0 }, 420); this.eclair("#ffe7c2", 0.6); this.o.sound("juste"); await this.wait(420); }
      else if (e.k === "erreur") { this.o.sound("rate"); this.secoue(6); await this.tampon(p.x, p.y - p.h * 0.5, false, big ? 74 : 46); this.monte(p.x, p.y - p.h, "-1", { bg: E.lilas, size: big ? 24 : 18 }); await this.wait(460); }
      else if (e.k === "resiste") { this.o.sound("parade"); this.nuage(p.x, p.y - p.h * 0.4, p.h * 0.6); await this.wait(360); }
      if (face) void this.move(face, { alpha: 0 }, 140);
    }
    if (ev.some((e) => e.k === "nuit-tombe")) { this.o.sound("corne"); this.eclair("#22304a", 0.8); await this.wait(420); }
  }
}
