/** Oracles des situations, lot 5 : chaque réponse est recalculée à partir du seul texte anglais. */
import { clean, only, type Oracle } from "./arcade-oracle";

const NUM = "(-?\\d+(?:\\.\\d+)?(?:/\\d+)?)";
const V3 = "\\((-?\\d+), (-?\\d+), (-?\\d+)\\)";
const F = (s: string) => { const [a, b] = s.split("/"); return b === undefined ? Number(a) : Number(a) / Number(b); };
/** Lit le texte (anglais, nettoyé) avec un motif où # est un nombre (entier, décimal ou fraction). */
const reader = (i: { statement: string; question: string }) => {
  const T = clean(`${i.statement} ${i.question}`);
  return { T, g: (re: string) => { const m = new RegExp(re.replace(/#/g, NUM).replace(/@/g, V3)).exec(T); return m ? m.slice(1).map(F) : null; }, has: (re: RegExp) => re.test(T) };
};
const rad = (deg: number) => (deg * Math.PI) / 180;
const dot = (u: number[], v: number[]) => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
const cross = (u: number[], v: number[]) => [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
const minus = (u: number[], v: number[]) => u.map((x, k) => x - v[k]!);
const len = (u: number[]) => Math.sqrt(dot(u, u));

export const SITU_ORACLES_5: Record<string, Oracle> = {
  "situ-mhs": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    if ((m = g("A # kg block on a smooth horizontal table is fixed to a spring of stiffness # N/m"))) {
      const [M, k] = m as [number, number], w = Math.sqrt(k / M), a = g("with amplitude # cm")?.[0];
      return has(/greatest force/) ? [w, (k * a!) / 100] : has(/greatest speed/) ? a! * w : w;
    }
    if (has(/needle of a sewing machine/)) {
      if ((m = g("over a stroke of # mm .*with ω = # rad/s"))) return (m[0]! / 2) * m[1]!;
      if ((m = g("greatest speed is # mm/s and its greatest acceleration is # mm/s"))) { const [V, Ac] = m as [number, number]; return [Ac / V, (V * V) / Ac]; }
      if ((m = g("with amplitude # mm\\. When it is # mm from the centre of its path, its speed is # mm/s"))) { const [a, x, v] = m as [number, number, number], w = v / Math.sqrt(a * a - x * x); return [w, a * w, w * w * x]; }
    }
    if ((m = g("between # m at low tide and # m at high tide"))) {
      const [lo, hi] = m as [number, number], M = (lo + hi) / 2, am = (hi - lo) / 2;
      if (has(/Give the amplitude/)) return [am, M];
      const h = g("depth of water at # pm")?.[0];
      if (h !== undefined) return M + am * Math.cos(rad(30 * h));
      const need = g("needs at least # m of water")?.[0];
      if (need !== undefined) return (Math.acos((need - M) / am) * 12) / Math.PI;
    }
    if ((m = g("a pendulum of length # m"))) {
      const w = Math.sqrt(10 / m[0]!), a = g("swings # cm each side")?.[0], x = g("when it is # cm from its lowest point")?.[0];
      if (x !== undefined) return [w * Math.sqrt(a! * a! - x * x), a! * w * w];
      return has(/greatest speed/) ? a! * w : w;
    }
    return `situation inconnue : ${T}`;
  },
  "situ-plan-incline": (i) => {
    const { T, g, has } = reader(i);
    const [s, co] = (g("sin α = # and cos α = #") ?? [NaN, NaN]) as [number, number], mu = g("μ = #")?.[0] ?? 0;
    let m: number[] | null;
    if ((m = g("dockers push a # kg crate"))) {
      const W = 10 * m[0]!, P = g("push with a force of # N")?.[0];
      if (P !== undefined) return [mu * W * co, (P - W * s - mu * W * co) / m[0]!];
      return has(/holds the crate at rest/) ? W * s : W * (s + mu * co);
    }
    if ((m = g("A # kg moto-taxi is parked"))) {
      const W = 10 * m[0]!, tan = s / co;
      if (has(/keeps it at rest/)) return W * s;
      if (has(/locked/)) { const k = Math.abs(mu - tan) < 1e-9 ? /point of slipping/ : mu > tan ? /stays at rest/ : /slides down/; return only(i, (l) => k.test(l)); }
      return tan;
    }
    if ((m = g("slides down a (?:smooth|rough) slide # m long"))) {
      const L = m[0]!, vb = g("reaches the bottom at # m/s")?.[0];
      if (vb !== undefined) { const a = (vb * vb) / (2 * L); return [a, (s - a / 10) / co]; }
      return Math.sqrt(2 * 10 * (s - mu * co) * L);
    }
    if ((m = g("a sack is sent at # m/s up a (?:smooth|rough) ramp"))) {
      const u = m[0]!, dist = (u * u) / (2 * 10 * (s + mu * co));
      return has(/slides back down/) ? [dist, 10 * (s - mu * co)] : dist;
    }
    return `situation inconnue : ${T}`;
  },
  "situ-projectile": (i) => {
    const { T, g, has } = reader(i);
    const [s, co] = (g("sin α = # and cos α = #") ?? [NaN, NaN]) as [number, number];
    let m: number[] | null;
    if ((m = g("kicks the ball from the ground at # m/s"))) {
      const ux = m[0]! * co, uy = m[0]! * s, X = g("wall of defenders stands # m away")?.[0];
      if (X !== undefined) { const t = X / ux; return [t, uy * t - 5 * t * t]; }
      return has(/horizontal and vertical components/) ? [ux, uy] : [uy / 10, (ux * uy) / 10];
    }
    if ((m = g("throws a stone horizontally at # m/s from a bridge # m above"))) {
      const [u, h] = m as [number, number], t = Math.sqrt(h / 5);
      return has(/reach the water/) ? t : has(/foot of the bridge/) ? u * t : [10 * t, Math.hypot(u, 10 * t)];
    }
    if ((m = g("throws a javelin at # m/s"))) { const Tf = (2 * m[0]! * s) / 10; return has(/in the air/) ? Tf : m[0]! * co * Tf; }
    if ((m = g("javelin, thrown from ground level .*lands # m away"))) { const u = Math.sqrt((m[0]! * 10) / (2 * s * co)); return [u, (u * s) ** 2 / 20]; }
    if ((m = g("flat roof of a house # m above the ground, a girl throws a ball at # m/s"))) {
      const [h, u] = m as [number, number], uy = u * s, ux = u * co;
      if (has(/highest point/)) return uy / 10;
      if (has(/greatest height/)) return h + (uy * uy) / 20;
      const t = (uy + Math.sqrt(uy * uy + 20 * h)) / 10;
      return [t, ux * t];
    }
    return `situation inconnue : ${T}`;
  },
  "situ-moments": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    const W2 = g("Fotso \\(# N\\)")?.[0];
    if ((m = g("plank, # m long and of weight # N, pivots at a point # m from its end A\\. Ngono \\(# N\\) sits at A"))) {
      const [L, Wp, p, W1] = m as [number, number, number, number];
      return [(W1 * p - Wp * (L / 2 - p)) / W2!, W1 + W2! + Wp];
    }
    if ((m = g("Ngono \\(# N\\) sits # m from the pivot"))) {
      const ab = g("Abena \\(# N\\) sits # m from the pivot on the same side") ?? [0, 0];
      return (m[0]! * m[1]! + ab[0]! * ab[1]!) / W2!;
    }
    if ((m = g("The load of # N acts # m from the wheel axle and the handles are held # m from the axle"))) {
      const [W, a, b] = m as [number, number, number], [w, e] = (g("barrow itself weighs # N, acting # m from the axle") ?? [0, 0]) as [number, number], Fh = (W * a + w * e) / b;
      return has(/force of the ground on the wheel/) ? [Fh, W + w - Fh] : Fh;
    }
    if ((m = g("plank, # m long and of weight # N, lies on the edge of the wharf with # m sticking out"))) {
      const [L, w, o] = m as [number, number, number], W = g("fisherman weighs # N")![0]!, arm = L / 2 - o, xm = (w * arm) / W;
      if (has(/least weight of a stone/)) return (W * o - w * arm) / (L - o);
      return has(/force of the edge/) ? [xm, W + w] : xm;
    }
    if ((m = g("tiles of the same material, of sides # cm and # cm"))) { const [a, b] = m as [number, number]; return ((a * a * a) / 2 + b * b * (a + b / 2)) / (a * a + b * b); }
    if ((m = g("rectangle # cm wide and # cm high, standing on the x-axis with a corner at O, and a second rectangle # cm wide and # cm high"))) {
      const [a, h, b, k] = m as [number, number, number, number], A1 = a * h, A2 = b * k;
      return [(A1 * (a / 2) + A2 * (a + b / 2)) / (A1 + A2), (A1 * (h / 2) + A2 * (k / 2)) / (A1 + A2)];
    }
    if ((m = g("square plate OABC of side # cm.*hole of side # cm"))) {
      const [S, t] = m as [number, number], M = S * S - t * t;
      return [(S * S * (S / 2) - t * t * (S - t / 2)) / M, (S * S * (S / 2) - t * t * (t / 2)) / M];
    }
    return `situation inconnue : ${T}`;
  },
  "situ-quantite-mouvement": (i) => {
    const { T, g } = reader(i);
    let m: number[] | null;
    if ((m = g("kicks a ball of mass # kg that is at rest; it leaves the boot at # m/s"))) return m[0]! * m[1]!;
    if ((m = g("ball of mass # kg arrives at a goalkeeper at # m/s, and is punched straight back at # m/s"))) {
      const I = m[0]! * (m[1]! + m[2]!), t = g("contact lasts # s")?.[0];
      return t === undefined ? I : [I, I / t];
    }
    if ((m = g("canoe moves forward at # m/s; hunter, canoe and gun have a mass of # kg, not counting a bullet of # g\\. The hunter fires the bullet forwards at # m/s"))) {
      const [w, M, mg, v] = m as [number, number, number, number], b = mg / 1000;
      return [((M + b) * w - b * v) / M, b * (v - w)];
    }
    if ((m = g("total mass of # kg"))) {
      const M = m[0]!, shot = g("bullet of # g horizontally at # m/s"), back = g("bullet of # g is fired horizontally, the canoe moves back at # m/s");
      if (shot) return ((shot[0]! / 1000) * shot[1]!) / M;
      if (back) return (M * back[1]!) / (back[0]! / 1000);
    }
    if ((m = g("Abena \\(# kg\\) and Tchamba \\(# kg\\)"))) {
      const [m1, m2] = m as [number, number], v1 = g("Abena rolls away at # m/s")?.[0], u = g("roll together on skateboards at # m/s")?.[0], v2 = g("Tchamba rolls away at # m/s")?.[0];
      if (v1 !== undefined) return (m1 * v1) / m2;
      if (u !== undefined) return ((m1 + m2) * u) / m2;
      if (v2 !== undefined) return [(m2 * v2) / m1, m2 * v2];
    }
    if ((m = g("push-cart of # kg carrying a porter of # kg rolls freely at # m/s"))) {
      const [M, p, u] = m as [number, number, number], s = g("at # m/s relative to the ground")![0]!;
      return [((M + p) * u + p * s) / M, p * (u + s)];
    }
    if ((m = g("push-cart of # kg rolls freely at # m/s"))) {
      const [M, u] = m as [number, number], sack = g("sack of # kg is dropped")?.[0], V = g("slow it to # m/s")?.[0];
      if (sack !== undefined) return (M * u) / (M + sack);
      if (V !== undefined) return (M * u) / V - M;
    }
    return `situation inconnue : ${T}`;
  },
  "situ-cinematique": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    if ((m = g("rider at # m/s sees a goat on the road and reacts after # s"))) {
      const [u, tr] = m as [number, number], a = g("brakes uniformly at # m/s")?.[0], Dd = g("goat is # m ahead")?.[0];
      if (a === undefined) return u * tr;
      const stop = u * tr + (u * u) / (2 * a);
      return Dd === undefined ? stop : [Dd - stop, tr + u / a];
    }
    if ((m = g("throws a stone vertically upwards at # m/s"))) {
      const u = m[0]!, h = g("is the stone # m above the ground")?.[0];
      if (h !== undefined) { const r = Math.sqrt(u * u - 20 * h); return [(u - r) / 10, (u + r) / 10]; }
      return has(/highest point/) ? u / 10 : (u * u) / 20;
    }
    if ((m = g("truck passes at a constant # m/s, the car starts from rest with acceleration # m/s"))) {
      const [V, a] = m as [number, number];
      return has(/same speed/) ? [V / a, (V * V) / (2 * a)] : has(/How far from the toll gate/) ? (2 * V * V) / a : (2 * V) / a;
    }
    if ((m = g("speeds up uniformly for # s to # m/s, keeps that speed for # s, then slows uniformly to rest in # s"))) {
      const [t1, V, t2, t3] = m as [number, number, number, number];
      return has(/distance separates/) ? V * (t1 / 2 + t2 + t3 / 2) : [V / t1, V / t3];
    }
    if ((m = g("two stations # m apart: it speeds up uniformly from rest for # s, runs at constant speed for # s, then slows uniformly to rest in # s"))) {
      const [X, t1, t2, t3] = m as [number, number, number, number];
      return [X / (t1 / 2 + t2 + t3 / 2), X / (t1 + t2 + t3)];
    }
    if ((m = g("s = 2t³ - #t² \\+ #t metres"))) {
      const [B, C] = m as [number, number], v = (t: number) => 6 * t * t - 2 * B * t + C, s = (t: number) => 2 * t ** 3 - B * t * t + C * t;
      const k = g("velocity at t = # s")?.[0];
      if (k !== undefined) return v(k);
      const r = Math.sqrt(4 * B * B - 24 * C), p = (2 * B - r) / 12, q = (2 * B + r) / 12;
      return has(/acceleration at the first moment of rest/) ? [12 * p - 2 * B, Math.abs(s(q) - s(p))] : [p, q];
    }
    return `situation inconnue : ${T}`;
  },
  "situ-coniques": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    if ((m = g("is the parabola x² = #y \\(in cm\\)"))) return m[0]! / 4;
    if ((m = g("it is # cm across and # cm deep"))) {
      const f = (m[0]! / 2) ** 2 / (4 * m[1]!), X = g("support bar is fixed # cm from the axis")?.[0];
      return X === undefined ? f : [f, (X * X) / (4 * f)];
    }
    if ((m = g("closest distance to the centre of the Earth is # thousand km and its greatest is # thousand km"))) {
      const [p, A] = m as [number, number], e = (A - p) / (A + p);
      return has(/semi-minor/) ? [e, Math.sqrt(p * A)] : has(/distance c from the centre/) ? [(A - p) / 2, e] : (p + A) / 2;
    }
    if ((m = g("it spans # m at water level and rises # m at the middle"))) {
      const a = m[0]! / 2, b = m[1]!, x = g("above the water # m from the middle")?.[0], H = g("flat cabin roof # m above the water")?.[0];
      if (x !== undefined) return b * Math.sqrt(1 - (x * x) / (a * a));
      if (H !== undefined) return 2 * a * Math.sqrt(1 - (H * H) / (b * b));
      return [a * a, b * b];
    }
    if ((m = g("at Kribi and Campo, # km apart\\. A ship finds it is # km farther"))) {
      const c = m[0]! / 2, a = m[1]! / 2, b = Math.sqrt(c * c - a * a);
      return has(/eccentricity/) ? [c / a, b / a] : b;
    }
    if ((m = g("hyperbola x²/# - y²/# = 1"))) {
      const [a2, b2] = m as [number, number], X = g("on the line x = #,")![0]!;
      return [Math.sqrt(b2 * ((X * X) / a2 - 1)), 2 * Math.sqrt(a2)];
    }
    return `situation inconnue : ${T}`;
  },
  "situ-coordonnees-polaires": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    if ((m = g("boat A at polar coordinates \\(# km, #°\\) and boat B at \\(# km, #°\\)"))) {
      const [r1, t1, r2, t2] = m as [number, number, number, number];
      return Math.sqrt(r1 * r1 + r2 * r2 - 2 * r1 * r2 * Math.cos(rad(t2 - t1)));
    }
    if ((m = g("boat A at polar coordinates \\(# km, #°\\)\\. Boat B is on the direction #°, # km from A"))) {
      const [r1, t1, t2, d] = m as [number, number, number, number], b = -2 * r1 * Math.cos(rad(t2 - t1)), c = r1 * r1 - d * d;
      return (-b + Math.sqrt(b * b - 4 * c)) / 2;
    }
    if ((m = g("polar equation r = #\\(1 \\+ cos θ\\)"))) {
      const a = m[0]!, t = g("direction θ = #°")?.[0];
      if (has(/kπ/)) return (3 * a * a) / 2;
      const r = a * (1 + Math.cos(rad(t!)));
      return has(/Cartesian x-coordinate/) ? [r, r * Math.cos(rad(t!))] : r;
    }
    if ((m = g("polar equation r = # cos θ \\(in metres\\)"))) return m[0]!;
    if ((m = g("polar equation r = # cos θ \\+ # sin θ"))) {
      const [P, Q] = m as [number, number];
      return has(/centre of the track/) ? [P / 2, Q / 2] : [Math.hypot(P, Q) / 2, Q];
    }
    if ((m = g("on the curve r = #/\\(1 \\+ \\(#\\)cos θ\\)"))) {
      const [l, e] = m as [number, number], near = l / (1 + e), far = l / (1 - e);
      return has(/θ = 90°/) ? [l, l / (1 - e * e)] : has(/closest and its greatest/) ? [near, far] : near;
    }
    return `situation inconnue : ${T}`;
  },
  "situ-vecteurs-3d": (i) => {
    const { T, g, has } = reader(i);
    let m: number[] | null;
    if ((m = g("takes off from point A@ and flies in a straight line to point B@"))) return len(minus(m.slice(3), m.slice(0, 3)));
    if ((m = g("leaves point A@ with constant velocity v = @ m/s"))) {
      const A = m.slice(0, 3), v = m.slice(3), t = g("position after # s")?.[0];
      if (t !== undefined) return A.map((x, k) => x + t * v[k]!);
      const H = g("height z = # m")![0]!, tt = (H - A[2]!) / v[2]!;
      return [tt, A[0]! + tt * v[0]!, A[1]! + tt * v[1]!];
    }
    if ((m = g("top at S@ and corners on the ground at A@ and B@"))) {
      const S = m.slice(0, 3), SA = minus(m.slice(3, 6), S), SB = minus(m.slice(6, 9), S), C = g("and C@: it is a pyramid");
      if (C) return Math.abs(dot(cross(SA, SB), minus(C, S))) / 6;
      return has(/scalar product/) ? dot(SA, SB) : len(cross(SA, SB)) / 2;
    }
    if ((m = g("force F = @ N while the crate moves by d = @ m"))) return dot(m.slice(0, 3), m.slice(3));
    if ((m = g("force F = @ N; the crate moves in the direction d = @"))) { const u = m.slice(3); return dot(m.slice(0, 3), u) / len(u); }
    if ((m = g("moves by d = @ m\\. A rope pulls it with a force F = \\((-?\\d+), k, (-?\\d+)\\) N"))) { const [d1, d2, d3, f1, f3] = m as [number, number, number, number, number]; return -(f1 * d1 + f3 * d3) / d2; }
    if ((m = g("plane through A@, B@ and C@"))) {
      const A = m.slice(0, 3), n = cross(minus(m.slice(3, 6), A), minus(m.slice(6, 9), A)), P = g("pole is at P@");
      if (P) return Math.abs(dot(n, P) - dot(n, A)) / len(n);
      return has(/What is d\?/) ? dot(n, A) : n;
    }
    return `situation inconnue : ${T}`;
  },
};
