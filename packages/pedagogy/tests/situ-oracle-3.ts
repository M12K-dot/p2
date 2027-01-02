/** Oracles des situations, lot 3 (géométrie) : chaque réponse est recalculée à partir du seul texte anglais. */
import { clean, ev, eq, only, type Oracle, type Seen } from "./arcade-oracle";

const D = "(-?\\d+(?:\\.\\d+)?)";
const txt = (i: Seen) => clean(`${i.statement} ${i.question}`);
const get = (t: string, re: string): number[] | null => { const m = new RegExp(re).exec(t); return m ? m.slice(1).map(Number) : null; };
const pts = (t: string) => [...t.matchAll(/\((-?\d+)(?: ;|,) (-?\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
const PI = 22 / 7;
const unknown = (t: string) => `situation inconnue : ${t}`;

type V3 = [number, number, number];
const sub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const dot = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const len = (u: V3) => Math.sqrt(dot(u, u));
const tiny = (x: number) => Math.abs(x) < 1e-9;
/** 0 parallèles, 1 sécantes, 2 non coplanaires. */
const relLines = (p: V3, u: V3, q: V3, v: V3) => (len(cross(u, v)) < 1e-9 ? 0 : tiny(dot(cross(u, v), sub(q, p))) ? 1 : 2);

export const SITU_ORACLES_3: Record<string, Oracle> = {
  "situ-volume": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "grain silo near Ngaoundere is a cylinder of radius (\\d+) m and height (\\d+) m, topped by a cone-shaped roof with the same radius and height (\\d+) m"))) {
      const [R, H, h] = m as [number, number, number], cone = (R * R * h) / 3, tot = R * R * H + cone;
      if (/volume of the roof/.test(t)) return cone;
      const g = get(t, "reaches a height of (\\d+) m");
      return g ? [tot, (R * R * g[0]!) / tot] : tot;
    }
    if ((m = get(t, "pyramid on a (\\d+) m by (\\d+) m rectangle base; its height is (\\d+) m"))) return (m[0]! * m[1]! * m[2]!) / 3;
    if ((m = get(t, "pyramid on a (\\d+) m by (\\d+) m rectangle base and holds (\\d+) m³ of air"))) return (3 * m[2]!) / (m[0]! * m[1]!);
    if ((m = get(t, "square base of side (\\d+) m, with height (\\d+) m\\. Its four"))) { const [s, h] = m as [number, number]; return [(s * s * h) / 3, 4 * ((s * Math.hypot(h, s / 2)) / 2)]; }
    if ((m = get(t, "leather football made in Douala is a sphere of radius (\\d+) cm"))) return 4 * m[0]! ** 2;
    if ((m = get(t, "half sphere with inner radius (\\d+) cm"))) return ((4 / 3) * m[0]! ** 3) / 2;
    if ((m = get(t, "cylinder of radius (\\d+) cm and height (\\d+) cm and casts all the metal into small balls of radius (\\d+) cm"))) return (Math.PI * m[0]! ** 2 * m[1]!) / ((4 / 3) * Math.PI * m[2]! ** 3);
    if ((m = get(t, "right triangle with legs (\\d+) dm and (\\d+) dm; the trough is (\\d+) dm long"))) return ((m[0]! * m[1]!) / 2) * m[2]!;
    if ((m = get(t, "(\\d+) m wide and (\\d+) m long\\. Its depth goes evenly from (\\d+) m at the shallow end to (\\d+) m"))) {
      const [W, L, a, b] = m as [number, number, number, number], V = ((a + b) / 2) * L * W, p = get(t, "pump delivers (\\d+) m³ per hour");
      return p ? [V, V / p[0]!] : V;
    }
    return unknown(t);
  },

  "situ-homothetie": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if (/shadow play at Foumban/.test(t)) {
      const a = get(t, "figurine (?:placed|standing) (\\d+) cm from the lamp")![0]!;
      if (/How far from the lamp is the wall/.test(t)) { const [h, s] = get(t, `figurine is (\\d+) cm tall and its shadow is ${D} cm tall`)!; return (a * s!) / h!; }
      const k = get(t, "Its shadow on the wall, (\\d+) cm from the lamp")![0]! / a;
      if ((m = get(t, "area of (\\d+) cm²"))) return [k, m[0]! * k * k];
      return get(t, "figurine is (\\d+) cm tall")![0]! * k;
    }
    let s: RegExpExecArray | null;
    if ((s = /enlarges a (\d+) cm by (\d+) cm photo with an enlargement of ratio ([\d/]+)\./.exec(t))) {
      const w = Number(s[1]), h = Number(s[2]), k = ev(s[3]!);
      return /perimeter/.test(t) ? 2 * (w + h) * k : w * h * k * k;
    }
    if ((m = get(t, "photo (\\d+) cm wide and (\\d+) cm high\\. The enlarged copy has an area of (\\d+) cm²"))) { const k = Math.sqrt(m[2]! / (m[0]! * m[1]!)); return [k, m[0]! * k]; }
    if (/grid map of Bertoua/.test(t)) {
      const P = pts(t);
      if (/unknown centre/.test(t)) { const k = get(t, "ratio (-?\\d+) and")![0]!, [A, B] = P as [[number, number], [number, number]]; return [(B[0] - k * A[0]) / (1 - k), (B[1] - k * A[1]) / (1 - k)]; }
      const [O, A, B] = P as [[number, number], [number, number], [number, number]];
      return A[0] !== O[0] ? (B[0] - O[0]) / (A[0] - O[0]) : (B[1] - O[1]) / (A[1] - O[1]);
    }
    let k: number | null = null;
    if ((s = /OA = (\d+) m and OA′ = (\d+) m, and A and A′ are on (the same side|opposite sides)/.exec(t))) k = ((s[3] === "the same side" ? 1 : -1) * Number(s[2])) / Number(s[1]);
    else if ((s = /OA = (\d+) m and AA′ = (\d+) m, and A′ lies (beyond A|on the other side)/.exec(t))) { const a = Number(s[1]), mm = Number(s[2]); k = s[3] === "beyond A" ? (a + mm) / a : -(mm - a) / a; }
    if (k !== null) { const kk = k; return only(i, (l) => eq(ev(l.replace(/^k = /, "")), kk)); }
    return unknown(t);
  },

  "situ-droites-remarquables": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "with a perimeter of (\\d+) dm and an area of (\\d+) dm²"))) return [m[0]! / 2, m[1]! / 4];
    if ((m = get(t, "AB = (\\d+) dm, AC = (\\d+) dm and BC = (\\d+) dm"))) {
      const [ab, ac, bc] = m as [number, number, number];
      if (/triangle AMN/.test(t)) return (ab + ac + bc) / 2;
      if (/trapezium MNCB/.test(t)) return ab / 2 + bc + ac / 2 + bc / 2;
    }
    if (/welder in Garoua/.test(t)) {
      if ((m = get(t, "GI = (\\d+) cm"))) return 3 * m[0]!;
      if ((m = get(t, "AG = (\\d+) cm"))) return [m[0]! / 2, (3 * m[0]!) / 2];
      const P = pts(t); if (P.length === 3) return [P.reduce((s, p) => s + p[0], 0) / 3, P.reduce((s, p) => s + p[1], 0) / 3];
    }
    if (/share one well W/.test(t)) {
      if (/Where must the well be dug/.test(t)) return only(i, (l) => /perpendicular bisectors/.test(l));
      if ((m = get(t, "CA = (\\d+) km and CB = (\\d+) km"))) return Math.hypot(m[0]!, m[1]!) / 2;
      if ((m = get(t, `CA = (\\d+) km, and the well turns out to be ${D} km`))) return [2 * m[1]!, Math.sqrt(4 * m[1]! ** 2 - m[0]! ** 2)];
    }
    if ((m = get(t, "Angle BAC = (\\d+)° and angle ABC = (\\d+)°"))) {
      const [a, b] = m as [number, number], C = 180 - a - b;
      if (/Which lines/.test(t)) return only(i, (l) => /^The angle bisectors$/.test(l));
      if (/angle ICB/.test(t)) return C / 2;
      if (/angle ACB and angle BIC/.test(t)) return [C, 180 - b / 2 - C / 2];
    }
    return unknown(t);
  },

  "situ-positions-espace": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "regular polygons with (\\d+) sides"))) {
      // Prisme construit numériquement : on classe chaque autre arête par rapport au pilier n°0.
      const n = m[0]!, V = (k: number, z: number): V3 => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n), z];
      const edges: [V3, V3][] = [];
      for (let k = 0; k < n; k++) { edges.push([V(k, 0), V(k, 1)]); edges.push([V(k, 0), V(k + 1, 0)]); edges.push([V(k, 1), V(k + 1, 1)]); }
      const [p0, p1] = edges[0]!, cnt = [0, 0, 0];
      for (const [a, b] of edges.slice(1)) cnt[relLines(p0, sub(p1, p0), a, sub(b, a))]!++;
      if (/parallel to it, meet it, and are skew/.test(t)) return cnt;
      if (/parallel to one pillar/.test(t)) return cnt[0]!;
      if (/skew to one pillar/.test(t)) return cnt[2]!;
    }
    if (/flagpole \[PH\] stands vertically/.test(t)) return only(i, (l) => l === "(PH) is perpendicular to (HA) and to (HB)");
    if ((m = get(t, "flagpole is (\\d+) m tall\\. A rope goes from its top P to a peg A on the flat ground, (\\d+) m from the foot H"))) return Math.hypot(m[0]!, m[1]!);
    if ((m = get(t, "floor ABCD is (\\d+) m by (\\d+) m and the room is (\\d+) m high"))) return [m[0]! ** 2 + m[1]! ** 2, Math.hypot(m[0]!, m[1]!, m[2]!)];
    if (/pyramid SABCD/.test(t)) {
      const P: Record<string, V3> = { A: [-1, -1, 0], B: [1, -1, 0], C: [1, 1, 0], D: [-1, 1, 0], S: [0, 0, 1.5] };
      let s: RegExpExecArray | null;
      if ((s = /lines \((\w)(\w)\) and \((\w)(\w)\)/.exec(t))) {
        const k = relLines(P[s[1]!]!, sub(P[s[2]!]!, P[s[1]!]!), P[s[3]!]!, sub(P[s[4]!]!, P[s[3]!]!));
        return only(i, (l) => [/parallel/, /meet/, /skew/][k]!.test(l));
      }
      if ((s = /line \((\w)(\w)\) relative to the plane \((\w)(\w)(\w)\w*\)/.exec(t))) {
        const a = P[s[1]!]!, u = sub(P[s[2]!]!, a), o = P[s[3]!]!, nr = cross(sub(P[s[4]!]!, o), sub(P[s[5]!]!, o));
        const k = !tiny(dot(u, nr)) ? 1 : tiny(dot(sub(a, o), nr)) ? 2 : 0;
        return only(i, (l) => [/parallel to the plane/, /meets the plane/, /lies in the plane/][k]!.test(l));
      }
    }
    if (/wire model of a cube/.test(t)) {
      const s = /lines \((\w)(\w)\) and \((\w)(\w)\)/.exec(t);
      if (s) {
        const P: Record<string, V3> = { A: [0, 0, 0], B: [3, 0, 0], C: [3, 3, 0], D: [0, 3, 0], E: [0, 0, 3], F: [3, 0, 3], G: [3, 3, 3], H: [0, 3, 3] };
        const u = sub(P[s[2]!]!, P[s[1]!]!), v = sub(P[s[4]!]!, P[s[3]!]!), cs = Math.min(1, Math.abs(dot(u, v)) / (len(u) * len(v)));
        return Math.round((Math.acos(cs) * 180) / Math.PI * 1e6) / 1e6;
      }
    }
    return unknown(t);
  },

  "situ-reduction": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "conical glass, point down, is (\\d+) cm tall and holds (\\d+) cm³ when full\\. It contains (\\d+) cm³ of water"))) { const k = Math.cbrt(m[2]! / m[1]!); return [k, m[0]! * k]; }
    if ((m = get(t, "conical glass, point down, is (\\d+) cm tall\\. Water fills it up to a height of (\\d+) cm"))) {
      const k = m[1]! / m[0]!, v = get(t, "full glass holds (\\d+) cm³");
      return v ? v[0]! * k ** 3 : k;
    }
    if ((m = get(t, "square base of side (\\d+) m, with height (\\d+) m\\. It is cut by a plane parallel to the base, (\\d+) m above the base"))) {
      const [s, H, h] = m as [number, number, number], k = (H - h) / H, V = (s * s * H) / 3;
      if (/side of the square cross-section/.test(t)) return s * k;
      if (/area of the cross-section/.test(t)) return (s * k) ** 2;
      return [V, V * (1 - k ** 3)];
    }
    if ((m = get(t, "built at scale 1/(\\d+)"))) {
      const n = m[0]!; let g: number[] | null;
      if ((g = get(t, "model is (\\d+) cm tall"))) return (g[0]! * n) / 100;
      if ((g = get(t, "outer surface of the model measures (\\d+) cm²"))) return (g[0]! * n * n) / 10000;
      if ((g = get(t, "tank of the real tower holds (\\d+) m³"))) return [1 / n ** 3, (g[0]! * 1000) / n ** 3];
    }
    if ((m = get(t, "small one is (\\d+) cm tall and the large one (\\d+) cm"))) {
      const k = m[0]! / m[1]!; let g: number[] | null;
      if ((g = get(t, "large wafer has a radius of (\\d+) cm"))) return g[0]! * k;
      if ((g = get(t, "made with (\\d+) cm² of biscuit"))) return g[0]! * k * k;
      return [1 / k ** 3, 1 / k ** 2];
    }
    return unknown(t);
  },

  "situ-thales": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "doorstep B, (\\d+) dm above the ground and (\\d+) dm from A horizontally"))) {
      const [H, L] = m as [number, number];
      const p = get(t, "post is (\\d+) dm tall"); if (p) return (L * p[0]!) / H;
      const x = get(t, "AP = (\\d+) dm")![0]!;
      return /length AQ/.test(t) ? [(H * x) / L, (Math.hypot(L, H) * x) / L] : (H * x) / L;
    }
    if ((m = get(t, `stick ${D} m tall\\. At the same moment, the stick's shadow is ${D} m long and the tree's shadow is ${D} m long`))) return (m[0]! * m[2]!) / m[1]!;
    if ((m = get(t, `stick ${D} m tall in the school yard of Mbalmayo, near a mango tree ${D} m tall\\. The stick's shadow is ${D} m long`))) return (m[1]! * m[2]!) / m[0]!;
    if ((m = get(t, `stick ${D} m tall, ${D} m from the foot of the tree.*The stick's shadow is ${D} m long`))) { const [s, x, a] = m as [number, number, number]; return [x + a, (s * (x + a)) / a]; }
    if (/shelf bracket ABC/.test(t)) {
      let par: boolean;
      if ((m = get(t, `AM = ${D} c?m, AB = ${D} c?m, AN = ${D} c?m and AC = ${D} c?m`))) par = eq(m[0]! / m[1]!, m[2]! / m[3]!);
      else if ((m = get(t, `AM = ${D} c?m, MB = ${D} c?m, AN = ${D} c?m and NC = ${D} c?m`))) par = eq(m[0]! / (m[0]! + m[1]!), m[2]! / (m[2]! + m[3]!));
      else return unknown(t);
      return only(i, (l) => (par ? /^Yes/ : /^No/).test(l));
    }
    if ((m = get(t, "river is (\\d+) m wide \\(AM = \\d+ m\\), MB = (\\d+) m and MN = (\\d+) m"))) return (m[2]! * (m[0]! + m[1]!)) / m[0]!;
    if ((m = get(t, "They measure MB = (\\d+) m, MN = (\\d+) m, BC = (\\d+) m and NC = (\\d+) m"))) { const [p, mn, bc, nc] = m as [number, number, number, number]; return [(mn * p) / (bc - mn), (mn * nc) / (bc - mn)]; }
    if ((m = get(t, "They measure MB = (\\d+) m, MN = (\\d+) m and BC = (\\d+) m"))) return (m[1]! * m[0]!) / (m[2]! - m[1]!);
    return unknown(t);
  },

  "situ-angle-cercle": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if (/round stadium of Japoma/.test(t)) {
      if ((m = get(t, "angle at the centre AOB is (\\d+)°"))) return [m[0]! / 2, 180 - m[0]! / 2];
      const x = get(t, "angle ASB = (\\d+)°")![0]!;
      return /small arc/.test(t) ? 180 - x : x;
    }
    if (/round hut in Foumban/.test(t)) {
      if ((m = get(t, "AC = (\\d+) m and BC = (\\d+) m"))) return Math.hypot(m[0]!, m[1]!) / 2;
      const x = get(t, "Angle CAB = (\\d+)°")![0]!;
      return /angle BOC and angle OCB/.test(t) ? [2 * x, 90 - x] : 90 - x;
    }
    if (/wall clock of the post office/.test(t)) {
      const small = (a: number) => { const g = ((a % 360) + 360) % 360; return Math.min(g, 360 - g); };
      if ((m = get(t, "At (\\d+) o'clock exactly"))) return small(30 * m[0]!);
      if ((m = get(t, "At half past (\\d+),"))) return small(30 * m[0]! + 0.5 * 30 - 6 * 30);
      if ((m = get(t, "marks (\\d+) and (\\d+)\\."))) {
        // Points du cadran ; angle au 12 entre les deux fils, calculé avec des vecteurs.
        const at = (h: number): V3 => [Math.sin((Math.PI * h) / 6), Math.cos((Math.PI * h) / 6), 0], P = at(0), u = sub(at(m[0]!), P), v = sub(at(m[1]!), P);
        return Math.round((Math.acos(dot(u, v) / (len(u) * len(v))) * 180) / Math.PI * 1e6) / 1e6;
      }
    }
    if ((m = get(t, "Angle DAB = (\\d+)°"))) return 180 - m[0]!;
    if ((m = get(t, "angle at the centre BOD standing on the arc through C is (\\d+)°"))) return 180 - m[0]! / 2;
    if ((m = get(t, "makes an angle of (\\d+)° with the path"))) return [m[0]!, 2 * m[0]!];
    return unknown(t);
  },

  "situ-trigo-rapport": (i) => {
    const t = txt(i);
    let m: number[] | null;
    const c60 = Math.cos(Math.PI / 3);
    if ((m = get(t, "ladder (\\d+) m long leans against the wall of a house in Bafia and makes an angle of 60° with the ground"))) return m[0]! * c60;
    if ((m = get(t, `at 60° with the ground, with its foot ${D} m from the wall`))) return m[0]! / c60;
    if ((m = get(t, "ladder (\\d+) m long leans against the wall of a house in Bafia; its foot is (\\d+) m from the wall"))) return [m[1]! / m[0]!, Math.sqrt(m[0]! ** 2 - m[1]! ** 2)];
    if ((m = get(t, `eyes are ${D} m above the ground\\. Standing (\\d+) m from a phone mast.*tan α = (\\d+)/(\\d+)`))) { const [e, d, a, b] = m as [number, number, number, number], al = Math.atan(a / b); return [e + d * Math.tan(al), d / Math.cos(al)]; }
    if ((m = get(t, "(\\d+) m from the foot of a phone mast in Bafang, the angle of elevation of the top is α, with tan α = (\\d+)/(\\d+)"))) return (m[0]! * m[1]!) / m[2]!;
    if ((m = get(t, "lighthouse of Limbe, (\\d+) m above the sea.*tan β = (\\d+)/(\\d+)"))) return (m[0]! * m[2]!) / m[1]!;
    if ((m = get(t, "is (\\d+) dm long along the slope and rises (\\d+) dm"))) {
      const [L, h] = m as [number, number], run = Math.sqrt(L * L - h * h);
      return /horizontal distance/.test(t) ? [run, h / run] : h / L;
    }
    if ((m = get(t, "with sin α = (\\d+)/(\\d+)\\. It is (\\d+) dm long"))) return (m[2]! * m[0]!) / m[1]!;
    const kn = /We know (\w+) = \d+ m/.exec(t), wa = /Which formula gives (\w+)\?/.exec(t);
    if (kn && wa) {
      const role: Record<string, string> = { HK: "opp", PH: "adj", PK: "hyp" }, known = kn[1]!, want = wa[1]!;
      const set = [role[known], role[want]].sort().join(), fn = set === "hyp,opp" ? "sin" : set === "adj,hyp" ? "cos" : "tan";
      const top = { sin: "opp", cos: "adj", tan: "opp" }[fn];
      const label = `${want} = ${known} ${role[want] === top ? "×" : "÷"} ${fn} α`;
      return only(i, (l) => l === label);
    }
    return unknown(t);
  },

  "situ-arc-secteur": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if (!/Take π = 22\/7/.test(t)) return unknown(t);
    if ((m = get(t, "pendulum of a wall clock in Buea is (\\d+) cm long; in one swing its tip turns through an angle of (\\d+)°"))) return (m[1]! / 360) * 2 * PI * m[0]!;
    if ((m = get(t, `pendulum of a wall clock in Buea is (\\d+) cm long; in one swing its tip travels ${D} cm along an arc`))) {
      const [R, s] = m as [number, number], th = (s / (2 * PI * R)) * 360;
      return /area swept/.test(t) ? [th, (th / 360) * PI * R * R] : th;
    }
    if ((m = get(t, "radius of (\\d+) cm and is cut into (\\d+) equal slices"))) {
      const [R, n] = m as [number, number];
      return /perimeter/.test(t) ? (2 * PI * R) / n + 2 * R : (PI * R * R) / n;
    }
    if ((m = get(t, `radius of (\\d+) cm\\. It is cut into equal slices, and the top of each slice has an area of ${D} cm²`))) { const n = (PI * m[0]! ** 2) / m[1]!; return [n, 360 / n]; }
    if ((m = get(t, "angle of (\\d+)°\\. Its arm is (\\d+) cm long, and its rubber blade covers the part of the arm from (\\d+) cm to"))) {
      const [th, R, r] = m as [number, number, number];
      return /tip of the arm travel/.test(t) ? (th / 360) * 2 * PI * R : (th / 360) * PI * (R * R - r * r);
    }
    if ((m = get(t, `angle of (\\d+)°\\. Its arm is (\\d+) cm long, and its rubber blade starts at the tip.*cleans ${D} cm² of glass`))) {
      const [th, R, A] = m as [number, number, number], r = Math.sqrt(R * R - A / ((th / 360) * PI));
      return [r, (th / 360) * 2 * PI * r];
    }
    if ((m = get(t, "sector of radius (\\d+) cm and angle (\\d+)°"))) {
      const [R, th] = m as [number, number], arc = (th / 360) * 2 * PI * R, rad = arc / (2 * PI);
      if (/and the area of cardboard/.test(t)) return [rad, (th / 360) * PI * R * R];
      if (/radius of the hat's opening/.test(t)) return rad;
      if (/circular edge/.test(t)) return arc;
    }
    return unknown(t);
  },

  "situ-barycentre": (i) => {
    const t = txt(i);
    let m: number[] | null;
    if ((m = get(t, "Amina \\((\\d+) kg\\) sits at end A and Brice \\((\\d+) kg\\) at end B, with AB = (\\d+) m"))) return (m[1]! * m[2]!) / (m[0]! + m[1]!);
    if ((m = get(t, `Amina \\((\\d+) kg\\) sits at A, ${D} m from G; Brice \\((\\d+) kg\\)`))) return (m[0]! * m[1]!) / m[2]!;
    if ((m = get(t, `Three children sit on it: (\\d+) kg at the mark 0, (\\d+) kg at the mark ${D} m and (\\d+) kg at the mark (\\d+) m`))) { const [a, b, p, c, L] = m as [number, number, number, number, number]; return (b * p + c * L) / (a + b + c); }
    if (/district in the West region/.test(t)) {
      const P = pts(t);
      if ((m = get(t, "have (\\d+), (\\d+) and (\\d+) thousand people"))) { const w = m, S = w[0]! + w[1]! + w[2]!; return [P.slice(0, 3).reduce((s, p, k) => s + w[k]! * p[0], 0) / S, P.slice(0, 3).reduce((s, p, k) => s + w[k]! * p[1], 0) / S]; }
      if ((m = get(t, "has (\\d+) thousand people and village B\\(-?\\d+(?: ;|,) -?\\d+\\) has (\\d+) thousand"))) { const [p, s] = m as [number, number], [A, B] = P as [[number, number], [number, number]]; return [(p * A[0] + s * B[0]) / (p + s), (p * A[1] + s * B[1]) / (p + s)]; }
      if ((m = get(t, "has (\\d+) thousand people\\. The new market G.*village B with (\\d+) thousand"))) { const [p, s] = m as [number, number], [A, G] = P as [[number, number], [number, number]]; return [((p + s) * G[0] - p * A[0]) / s, ((p + s) * G[1] - p * A[1]) / s]; }
    }
    let s: RegExpExecArray | null;
    if ((s = /satisfies (-?)(\d+ )?GA⃗ ([+-]) (\d+ )?GB⃗ = 0⃗/.exec(t))) {
      const a = (s[1] ? -1 : 1) * (s[2] ? Number(s[2]) : 1), b = (s[3] === "-" ? -1 : 1) * (s[4] ? Number(s[4]) : 1);
      // A en 0, B en 1 : on cherche g tel que a(0 − g) + b(1 − g) = 0.
      return b / (a + b);
    }
    if ((s = /AG⃗ = (\S+) AB⃗\. G is the barycentre of \(A, α\) and \(B, β\), with α \+ β = (\d+)/.exec(t))) { const k = ev(s[1]!), n = Number(s[2]); return [n - k * n, k * n]; }
    if ((m = get(t, "two stakes A and B are (\\d+) m apart"))) {
      const L = m[0]!; let g: number[] | null;
      if ((g = get(t, "= k MG⃗, where G is the barycentre of \\(A, (\\d+)\\) and \\(B, (\\d+)\\)"))) return g[0]! + g[1]!;
      if ((g = get(t, "‖(\\d+)MA⃗ \\+ (\\d+)MB⃗‖ = (\\d+) m"))) { const [a, b, C] = g as [number, number, number]; return /Find AG/.test(t) ? [(b * L) / (a + b), C / (a + b)] : C / (a + b); }
    }
    return unknown(t);
  },
};
