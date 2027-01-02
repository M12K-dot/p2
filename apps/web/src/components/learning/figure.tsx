import type { Figure } from "@p2/pedagogy";
import type { ReactNode } from "react";

/**
 * Figures des énoncés, dessinées en SVG à partir des données du moteur.
 * Encre indigo, aplats soleil et latérite, comme le reste de P2. Le texte de
 * remplacement vient du moteur ; aucune figure ne contient la réponse.
 */
const INK = "var(--color-ndop-700)", SOFT = "var(--color-ndop-50)", GRID = "var(--color-trait)", SUN = "var(--color-soleil-400)", CLAY = "var(--color-laterite-500)", LEAF = "var(--color-kola-500)", MUTE = "var(--color-encre-3)";
const CURVES = [INK, CLAY, LEAF];
const f2 = (x: number) => Math.round(x * 100) / 100;

function Label({ x, y, children, anchor = "middle", color = "var(--color-encre)", size = 15, halo = true }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end"; color?: string; size?: number; halo?: boolean }) {
  if (children === undefined || children === "") return null;
  return (
    <text x={f2(x)} y={f2(y)} textAnchor={anchor} dominantBaseline="central" fontSize={size} fontWeight={650} fill={color}
      {...(halo ? { stroke: "#fff", strokeWidth: 4, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})} style={{ fontFamily: "var(--font-sans)" }}>{children}</text>
  );
}

function Frame({ w, h, alt, children }: { w: number; h: number; alt: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={alt} className="mx-auto block h-auto w-full" style={{ maxWidth: w * 1.25 }}>
      {children}
    </svg>
  );
}

type P = [number, number];
const pts = (a: P[]) => a.map((p) => p.map(f2).join(",")).join(" ");
/** Milieu de [p, q] décalé vers l'extérieur de la figure (loin de `c`). */
function outside(p: P, q: P, c: P, d = 16): P {
  const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[1] - p[1], ny = p[0] - q[0], n = Math.hypot(nx, ny) || 1;
  const s = (mx + nx - c[0]) ** 2 + (my + ny - c[1]) ** 2 > (mx - nx - c[0]) ** 2 + (my - ny - c[1]) ** 2 ? 1 : -1;
  return [mx + (s * nx * d) / n, my + (s * ny * d) / n];
}

/** `bare` : le même repère, sans sa grille (pour dessiner par-dessus). */
export function Plane({ xmin, xmax, ymin, ymax, children, w = 340, bare = false }: { xmin: number; xmax: number; ymin: number; ymax: number; children?: (sx: (x: number) => number, sy: (y: number) => number) => ReactNode; w?: number; bare?: boolean }) {
  const pad = 14, u = (w - 2 * pad) / (xmax - xmin), h = Math.min(w, u * (ymax - ymin) + 2 * pad), v = (h - 2 * pad) / (ymax - ymin);
  const sx = (x: number) => pad + (x - xmin) * u, sy = (y: number) => h - pad - (y - ymin) * v;
  const step = (a: number, b: number) => ((b - a) > 24 ? 5 : (b - a) > 14 ? 2 : 1);
  const range = (a: number, b: number) => { const s = step(a, b), out: number[] = []; for (let i = Math.ceil(a / s) * s; i <= b; i += s) out.push(i); return out; };
  const ox = sx(Math.min(Math.max(0, xmin), xmax)), oy = sy(Math.min(Math.max(0, ymin), ymax));
  if (bare) return <>{children?.(sx, sy)}</>;
  return (
    <>
      <rect x={pad} y={pad} width={w - 2 * pad} height={h - 2 * pad} fill="#fff" />
      <g stroke={GRID} strokeWidth={1}>
        {range(xmin, xmax).map((x) => <line key={`x${x}`} x1={sx(x)} x2={sx(x)} y1={pad} y2={h - pad} />)}
        {range(ymin, ymax).map((y) => <line key={`y${y}`} y1={sy(y)} y2={sy(y)} x1={pad} x2={w - pad} />)}
      </g>
      <g stroke={MUTE} strokeWidth={1.8} strokeLinecap="round">
        <path d={`M${pad} ${oy}H${w - pad}m-6 -4 6 4 -6 4`} fill="none" />
        <path d={`M${ox} ${h - pad}V${pad}m-4 6 4 -6 4 6`} fill="none" />
      </g>
      <g fontSize={11} fill={MUTE} stroke="#fff" strokeWidth={3} paintOrder="stroke" style={{ fontFamily: "var(--font-sans)" }}>
        {range(xmin, xmax).filter((x) => x !== 0).map((x) => <text key={x} x={sx(x)} y={oy + 11} textAnchor="middle">{String(x).replace("-", "−")}</text>)}
        {/* axe collé au bord gauche : un nombre à deux chiffres passe à droite, sinon il serait coupé */}
        {range(ymin, ymax).filter((y) => y !== 0).map((y) => <text key={y} x={ox < 18 && Math.max(Math.abs(ymin), ymax) > 9 ? ox + 5 : ox - 5} y={sy(y) + 3.5} textAnchor={ox < 18 && Math.max(Math.abs(ymin), ymax) > 9 ? "start" : "end"}>{String(y).replace("-", "−")}</text>)}
      </g>
      {children?.(sx, sy)}
    </>
  );
}
export const planeHeight = (g: { xmin: number; xmax: number; ymin: number; ymax: number }, w = 340) => Math.min(w, ((w - 28) / (g.xmax - g.xmin)) * (g.ymax - g.ymin) + 28);

/**
 * Tracé d'un polynôme, coupé exactement au bord du cadre : on cherche où la
 * courbe sort, au lieu de s'arrêter au dernier point calculé. Sans cela, une
 * courbe raide semblait finir en l'air, un carreau ou plus avant le bord.
 */
export function curvePath(poly: number[], g: { xmin: number; xmax: number; ymin: number; ymax: number }, sx: (x: number) => number, sy: (y: number) => number): string {
  const val = (x: number) => poly.reduceRight((acc, c) => acc * x + c, 0);
  const inside = (x: number) => { const y = val(x); return y >= g.ymin - 1e-9 && y <= g.ymax + 1e-9; };
  /** Bord entre un point dedans et un point dehors. */
  const edge = (a: number, b: number) => { for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (inside(m)) a = m; else b = m; } return a; };
  const pt = (x: number) => `${f2(sx(x))} ${f2(sy(val(x)))}`;
  if (poly.length <= 2) { // une droite, même presque verticale, se coupe par le calcul
    const [p = 0, m = 0] = poly;
    const xs = m === 0 ? (p >= g.ymin && p <= g.ymax ? [g.xmin, g.xmax] : []) : [(g.ymin - p) / m, (g.ymax - p) / m].sort((a, b) => a - b);
    const a = Math.max(g.xmin, xs[0] ?? Infinity), b = Math.min(g.xmax, xs[1] ?? -Infinity);
    return a < b ? `M${pt(a)}L${pt(b)}` : "";
  }
  const n = 220, at = (i: number) => g.xmin + ((g.xmax - g.xmin) * i) / n;
  let d = "", pen = false;
  for (let i = 0; i <= n; i++) {
    const x = at(i), ok = inside(x);
    if (ok && !pen) d += i > 0 ? `M${pt(edge(x, at(i - 1)))}L${pt(x)}` : `M${pt(x)}`;
    else if (ok) d += `L${pt(x)}`;
    else if (pen) d += `L${pt(edge(at(i - 1), x))}`;
    // un sommet peut dépasser entre deux points dehors : assez rare et assez fin pour ne pas se voir (220 pas)
    pen = ok;
  }
  return d;
}

function Drawing({ f }: { f: Figure }) {
  switch (f.kind) {
    case "plot": {
      const h = planeHeight(f);
      return (
        <Frame w={340} h={h} alt={f.alt}>
          <Plane {...f}>
            {(sx, sy) => (
              <>
                {f.curves.map((c, i) => <path key={i} d={curvePath(c.poly, f, sx, sy)} fill="none" stroke={CURVES[i % CURVES.length]} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />)}
                {(f.points ?? []).map((p, i) => <g key={i}><circle cx={sx(p.x)} cy={sy(p.y)} r={5.5} fill={SUN} stroke={INK} strokeWidth={2} /><Label x={sx(p.x) + 11} y={sy(p.y) - 11} anchor="start">{p.label}</Label></g>)}
                {f.curves.map((c, i) => (c.label ? <Label key={i} x={326} y={24 + i * 18} anchor="end" color={CURVES[i % CURVES.length]!}>{c.label}</Label> : null))}
              </>
            )}
          </Plane>
        </Frame>
      );
    }
    case "right-triangle": {
      const k = Math.min(210 / f.base, 140 / f.height), b = Math.max(70, f.base * k), a = Math.max(56, f.height * k);
      const A: P = [46, 176], B: P = [46 + b, 176], C: P = [46, 176 - a], g: P = [46 + b / 3, 176 - a / 3], hyp = outside(B, C, g, 18);
      return (
        <Frame w={300} h={208} alt={f.alt}>
          <polygon points={pts([A, B, C])} fill={SOFT} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d={`M${A[0]} ${A[1] - 16}h16v16`} fill="none" stroke={CLAY} strokeWidth={2.2} />
          {f.labels.angle ? <><path d={`M${f2(B[0] - 34)} ${B[1]}A34 34 0 0 1 ${f2(B[0] - 34 * Math.cos(Math.atan2(a, b)))} ${f2(B[1] - 34 * Math.sin(Math.atan2(a, b)))}`} fill="none" stroke={CLAY} strokeWidth={2.4} /><Label x={B[0] - 52} y={B[1] - 13}>{f.labels.angle}</Label></> : null}
          <Label x={46 + b / 2} y={194}>{f.labels.base}</Label>
          <Label x={38} y={176 - a / 2} anchor="end">{f.labels.height}</Label>
          <Label x={hyp[0]} y={hyp[1]} anchor="start">{f.labels.hyp}</Label>
        </Frame>
      );
    }
    case "thales": {
      const A: P = [160, 22], B: P = [44, 196], C: P = [276, 196], t = Math.min(0.72, Math.max(0.34, f.ratio)), at = (p: P): P => [A[0] + (p[0] - A[0]) * t, A[1] + (p[1] - A[1]) * t], M = at(B), N = at(C), L = f.labels; // AB et AC se lisent dans l'énoncé
      const side = (p: P, q: P, d: number, s: string | undefined, anchor: "start" | "end") => { const [x, y] = outside(p, q, [160, 130], d); return <Label x={x} y={y} anchor={anchor}>{s}</Label>; };
      return (
        <Frame w={320} h={226} alt={f.alt}>
          <polygon points={pts([A, B, C])} fill={SOFT} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <line x1={M[0]} y1={M[1]} x2={N[0]} y2={N[1]} stroke={CLAY} strokeWidth={3} />
          {([[A, "A", 0, -12], [B, "B", -14, 4], [C, "C", 14, 4], [M, "M", 15, -9], [N, "N", -15, -9]] as const).map(([p, s, dx, dy]) => <Label key={s} x={p[0] + dx} y={p[1] + dy} color={s === "M" || s === "N" ? CLAY : INK}>{s}</Label>)}
          {side(A, M, 12, L.am, "end")}
          {side(A, N, 12, L.an, "start")}
          {L.mn ? <Label x={(M[0] + N[0]) / 2} y={M[1] + 14}>{L.mn}</Label> : null}
          {L.bc ? <Label x={160} y={212}>{L.bc}</Label> : null}
        </Frame>
      );
    }
    case "triangle": {
      const [a, b] = f.angles.map((x) => (x * Math.PI) / 180) as [number, number, number], base = 220, cx = (base * Math.tan(b)) / (Math.tan(a) + Math.tan(b));
      const right = Math.abs(f.angles[0] - 90) < 0.01, rightB = Math.abs(f.angles[1] - 90) < 0.01;
      const hx = right ? 0 : rightB ? base : cx, hy = right ? base * Math.tan(b) : hx * Math.tan(a), k = Math.min(1, 150 / hy), w = base * k;
      const x0 = 160 - w / 2 - Math.min(0, hx * k) / 2 - Math.max(0, hx * k - w) / 2, A: P = [x0, 180], B: P = [x0 + w, 180], C: P = [x0 + hx * k, 180 - hy * k], g: P = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
      const inside = (p: P): P => { const d = Math.hypot(g[0] - p[0], g[1] - p[1]) || 1, r = Math.min(34, d * 0.55); return [p[0] + ((g[0] - p[0]) * r) / d, p[1] + ((g[1] - p[1]) * r) / d]; };
      return (
        <Frame w={320} h={200} alt={f.alt}>
          <polygon points={pts([A, B, C])} fill={SOFT} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {([A, B, C] as P[]).map((p, i) => { const q = inside(p); return <Label key={i} x={q[0]} y={q[1]} color={f.labels[i] === "?" ? CLAY : undefined}>{f.labels[i]}</Label>; })}
        </Frame>
      );
    }
    case "circle-angle": {
      const c: P = [120, 112], r = 88, half = (Math.min(168, f.center) * Math.PI) / 360, at = (t: number): P => [c[0] + r * Math.sin(t), c[1] + r * Math.cos(t)];
      const A = at(-half), B = at(half);
      // sommet loin de l'arc, et corde qui ne frôle pas le centre
      const M = at(half <= 1 ? Math.PI - half - 0.6 : Math.PI - 0.2), mid: P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], md = Math.hypot(mid[0] - M[0], mid[1] - M[1]);
      return (
        <Frame w={240} h={224} alt={f.alt}>
          <circle cx={c[0]} cy={c[1]} r={r} fill={SOFT} stroke={INK} strokeWidth={3} />
          <polyline points={pts([A, c, B])} fill="none" stroke={CLAY} strokeWidth={3} strokeLinejoin="round" />
          <polyline points={pts([A, M, B])} fill="none" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
          <circle cx={c[0]} cy={c[1]} r={3.5} fill={CLAY} />
          <Label x={c[0]} y={c[1] - 15} color={CLAY}>{f.labels.center}</Label>
          <Label x={M[0] + ((mid[0] - M[0]) * 44) / md} y={M[1] + ((mid[1] - M[1]) * 44) / md}>{f.labels.inscribed}</Label>
          <Label x={c[0] - 14} y={c[1] + 2} color={CLAY} size={13}>O</Label>
        </Frame>
      );
    }
    case "rect": {
      const k = Math.min(210 / f.w, 120 / f.h), w = Math.max(60, f.w * k), h = Math.max(44, f.h * k), x = 150 - w / 2;
      return (
        <Frame w={300} h={h + 54} alt={f.alt}>
          <rect x={x} y={14} width={w} height={h} fill={SOFT} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          {([[x, 14, 1, 1], [x + w, 14, -1, 1], [x, 14 + h, 1, -1], [x + w, 14 + h, -1, -1]] as const).map(([a, b, i, j], n) => <path key={n} d={`M${a + 10 * i} ${b}v${10 * j}h${-10 * i}`} fill="none" stroke={CLAY} strokeWidth={1.8} />)}
          <Label x={150} y={h + 34}>{f.labels.w}</Label>
          <Label x={x - 9} y={14 + h / 2} anchor="end">{f.labels.h}</Label>
        </Frame>
      );
    }
    case "box": return (
      <Frame w={300} h={200} alt={f.alt}>
        <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
          <polygon points="50,78 200,78 200,168 50,168" fill={SOFT} />
          <polygon points="50,78 100,34 250,34 200,78" fill="#fff" />
          <polygon points="200,78 250,34 250,124 200,168" fill="var(--color-ndop-100)" />
          <path d="M50 168 100 124H250M100 124V34" fill="none" strokeWidth={1.6} strokeDasharray="5 5" opacity={0.55} />
        </g>
        <Label x={125} y={185}>{f.labels.l}</Label><Label x={236} y={154} anchor="start">{f.labels.w}</Label><Label x={41} y={123} anchor="end">{f.labels.h}</Label>
      </Frame>
    );
    case "bars": {
      const n = f.values.length, W = 330, H = 190, x0 = 44, y0 = 160, slot = (W - x0 - 10) / n, sy = (v: number) => y0 - (v / f.ymax) * 140, ticks: number[] = [];
      for (let v = 0; v <= f.ymax; v += f.step) ticks.push(v);
      return (
        <Frame w={W} h={H} alt={f.alt}>
          {ticks.map((v, i) => <g key={v}><line x1={x0} x2={W - 6} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? MUTE : GRID} strokeWidth={v === 0 ? 1.8 : 1} />{ticks.length <= 11 || i % 2 === 0 ? <Label x={x0 - 7} y={sy(v)} anchor="end" size={11.5} color={MUTE} halo={false}>{v}</Label> : null}</g>)}
          {f.values.map((v, i) => <g key={i}><rect x={x0 + slot * i + slot * 0.22} y={sy(v)} width={slot * 0.56} height={Math.max(0, y0 - sy(v))} rx={3} fill={i % 2 ? CLAY : "var(--color-ndop-500)"} /><Label x={x0 + slot * (i + 0.5)} y={y0 + 15} size={12.5} halo={false}>{f.labels[i]}</Label></g>)}
        </Frame>
      );
    }
    case "parts": {
      const w = 300 / f.total;
      return (
        <Frame w={312} h={72} alt={f.alt}>
          {Array.from({ length: f.total }, (_, i) => <rect key={i} x={6 + i * w} y={8} width={w} height={56} fill={i < f.shaded ? SUN : "#fff"} stroke={INK} strokeWidth={2.4} />)}
          {Array.from({ length: f.shaded }, (_, i) => <path key={i} d={`M${f2(6 + (i + 0.5) * w)} ${26}l${f2(Math.min(9, w / 4))} 10 -${f2(Math.min(9, w / 4))} 10 -${f2(Math.min(9, w / 4))} -10Z`} fill="none" stroke="var(--color-soleil-700)" strokeWidth={1.6} />)}
        </Frame>
      );
    }
    case "unit-circle": {
      const t = (f.deg * Math.PI) / 180, x = 120 + 84 * Math.cos(t), y = 112 - 84 * Math.sin(t), d = ((f.deg % 360) + 360) % 360, ax = 120 + 26 * Math.cos(t), ay = 112 - 26 * Math.sin(t);
      return (
        <Frame w={240} h={224} alt={f.alt}>
          <path d="M14 112H230m-6 -4 6 4 -6 4M120 214V10m-4 6 4 -6 4 6" stroke={MUTE} strokeWidth={1.8} fill="none" />
          <circle cx={120} cy={112} r={84} fill="none" stroke={INK} strokeWidth={3} />
          <path d={`M${f2(x)} 112V${f2(y)}H120`} fill="none" stroke={CLAY} strokeWidth={2} strokeDasharray="5 4" />
          <line x1={120} y1={112} x2={x} y2={y} stroke={INK} strokeWidth={2.6} />
          {d ? <path d={`M146 112A26 26 0 ${d > 180 ? 1 : 0} 0 ${f2(ax)} ${f2(ay)}`} fill="none" stroke={CLAY} strokeWidth={2.4} /> : null}
          <circle cx={x} cy={y} r={6} fill={SUN} stroke={INK} strokeWidth={2} />
          <Label x={x + (x >= 120 ? 13 : -13)} y={y + (y <= 112 ? -11 : 11)}>M</Label>
          <Label x={215} y={126} size={12} color={MUTE}>1</Label><Label x={109} y={20} size={12} color={MUTE}>1</Label>
        </Frame>
      );
    }
    case "tree": {
      const x = [24, 128, 246], y1 = [54, 150], y2 = [28, 80, 124, 176];
      const edge = (a: P, b: P, s: string) => <><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={2.4} strokeLinecap="round" /><Label x={(a[0] + b[0]) / 2} y={(a[1] + b[1]) / 2 + (b[1] < a[1] ? -11 : 11)} size={13} color={s === "?" ? CLAY : undefined}>{s}</Label></>;
      return (
        <Frame w={290} h={204} alt={f.alt}>
          {f.first.map((n, i) => <g key={i}>{edge([x[0]!, 102], [x[1]! - 14, y1[i]!], f.p[i]!)}<Label x={x[1]!} y={y1[i]!} color={INK}>{n}</Label>
            {f.second.map((m, j) => <g key={j}>{edge([x[1]! + 14, y1[i]!], [x[2]! - 14, y2[i * 2 + j]!], f.q[i * 2 + j]!)}<Label x={x[2]!} y={y2[i * 2 + j]!} color={INK}>{m}</Label></g>)}</g>)}
          <circle cx={x[0]} cy={102} r={4.5} fill={CLAY} />
        </Frame>
      );
    }
    case "venn": return (
      <Frame w={320} h={210} alt={f.alt}>
        <rect x={6} y={6} width={308} height={198} rx={12} fill="#fff" stroke={INK} strokeWidth={2.4} />
        <circle cx={122} cy={116} r={66} fill={SUN} fillOpacity={0.42} stroke={INK} strokeWidth={2.6} />
        <circle cx={198} cy={116} r={66} fill={CLAY} fillOpacity={0.26} stroke={INK} strokeWidth={2.6} />
        <Label x={90} y={32} size={14} color={INK}>{f.names[0]}</Label><Label x={230} y={32} size={14} color={INK}>{f.names[1]}</Label>
        <Label x={92} y={116} size={18} halo={false}>{f.onlyA}</Label><Label x={160} y={116} size={18} halo={false}>{f.both}</Label><Label x={228} y={116} size={18} halo={false}>{f.onlyB}</Label>
        <Label x={294} y={188} size={15} color={MUTE} halo={false}>{f.outside}</Label>
      </Frame>
    );
    case "table": return (
      <div className="overflow-x-auto rounded-2xl border border-trait bg-white">
        <table className="w-full text-center text-[0.98rem]">
          <thead className="bg-ndop-50 text-ndop-800"><tr>{f.head.map((h, i) => <th key={i} scope={i ? "col" : undefined} className="px-3 py-2 font-semibold first:text-left">{h}</th>)}</tr></thead>
          <tbody>{f.rows.map((r, i) => <tr key={i} className="border-t border-trait">{r.map((c, j) => j === 0 ? <th key={j} scope="row" className="px-3 py-2 text-left font-semibold">{c}</th> : <td key={j} className={c === "?" ? "px-3 py-2 font-bold text-laterite-600" : "px-3 py-2 tabular-nums"}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
}

export function FigureView({ figure }: { figure: Figure }) {
  return <figure className="my-4"><Drawing f={figure} /></figure>;
}
