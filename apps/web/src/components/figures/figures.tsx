import type { ReactNode } from "react";

/**
 * Les figures du tableau : celles que l'enseignant trace pour expliquer la leçon.
 * Chacune est exacte (les courbes sont calculées) et tient dans 160 × 120.
 * Craie blanche pour le tracé, jaune pour ce qu'il faut regarder, bleue et rose
 * pour distinguer deux grandeurs. Aucune figure n'est là pour décorer.
 */
const W = "var(--color-craie-blanche)", Y = "var(--color-craie-jaune)", B = "var(--color-craie-bleue)", R = "var(--color-craie-rose)";
const n = (v: number) => Math.round(v * 100) / 100;

/** Courbe d'une fonction : origine (ox, oy), échelles sx et sy, sans couper là où elle n'est pas définie. */
const curve = (f: (x: number) => number, a: number, b: number, ox: number, oy: number, sx: number, sy = sx) =>
  Array.from({ length: 41 }, (_, i) => a + ((b - a) * i) / 40).map((x, i) => `${i ? "L" : "M"}${n(ox + x * sx)} ${n(oy - f(x) * sy)}`).join("");
const L = ({ d, c = W, w = 2.4, dash, fill = "none", o }: { d: string; c?: string; w?: number; dash?: string; fill?: string; o?: number }) =>
  <path d={d} fill={fill} stroke={c} strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
const Dot = ({ x, y, c = Y, r = 3.6 }: { x: number; y: number; c?: string; r?: number }) => <circle cx={x} cy={y} r={r} fill={c} />;
const T = ({ x, y, c = W, s = 12, a = "middle", children }: { x: number; y: number; c?: string; s?: number; a?: "start" | "middle" | "end"; children: ReactNode }) =>
  <text x={x} y={y} fill={c} fontSize={s} textAnchor={a} fontWeight={600} style={{ fontFamily: "var(--font-sans)" }}>{children}</text>;
/** Flèche de (x1, y1) à (x2, y2). */
const Arrow = ({ x1, y1, x2, y2, c = Y, w = 2.6 }: { x1: number; y1: number; x2: number; y2: number; c?: string; w?: number }) => {
  const t = Math.atan2(y2 - y1, x2 - x1), p = (k: number) => `${n(x2 - 8 * Math.cos(t + k))} ${n(y2 - 8 * Math.sin(t + k))}`;
  return <L c={c} w={w} d={`M${x1} ${y1}L${x2} ${y2}M${p(0.45)}L${x2} ${y2}L${p(-0.45)}`} />;
};
const Axes = ({ ox, oy, x0 = 12, x1 = 148, y0 = 108, y1 = 12 }: { ox: number; oy: number; x0?: number; x1?: number; y0?: number; y1?: number }) =>
  <L w={1.6} o={0.75} d={`M${x0} ${oy}H${x1}m-5-3 5 3-5 3M${ox} ${y0}V${y1}m-3 5 3-5 3 5`} />;
const NumberLine = ({ y = 64, from, step, count, x = 20, gap }: { y?: number; from: number; step: number; count: number; x?: number; gap: number }) => (
  <><L w={1.8} d={`M10 ${y}H150m-5-3 5 3-5 3${Array.from({ length: count }, (_, i) => `M${x + i * gap} ${y - 4}v8`).join("")}`} />
    {Array.from({ length: count }, (_, i) => <T key={i} x={x + i * gap} y={y + 20} s={11}>{String(n(from + i * step)).replace(".", ",").replace("-", "−")}</T>)}</>
);
const ring = (cx: number, cy: number, r: number, k: number, from = 0) => Array.from({ length: k }, (_, i) => [n(cx + r * Math.cos(from + (2 * Math.PI * i) / k)), n(cy + r * Math.sin(from + (2 * Math.PI * i) / k))] as const);

const FIGURES = {
  // ── nombres et calcul ──
  addition: <><T x={92} y={38} s={26}>4 7</T><T x={92} y={68} s={26}>3 8</T><T x={52} y={68} s={24}>+</T><L d="M44 78h76" /><T x={92} y={106} s={26} c={Y}>8 5</T><T x={78} y={16} s={12} c={B}>1</T></>,
  droite: <><NumberLine y={62} from={-3} step={1} count={7} x={20} gap={20} /><L c={Y} d="M100 46q-30-22-60 0m1-8-1 8 8 0" /><T x={70} y={26} s={12} c={Y}>− 3</T><Dot x={100} y={62} /><Dot x={40} y={62} c={R} /></>,
  decimaux: <><NumberLine y={62} from={0} step={0.5} count={5} x={24} gap={28} /><L w={1.2} o={0.7} d={Array.from({ length: 21 }, (_, i) => `M${n(24 + i * 5.6)} 60v4`).join("")} /><Arrow x1={63.2} y1={28} x2={63.2} y2={54} /><T x={63.2} y={22} c={Y}>0,7</T></>,
  fraction: <><path d="M80 60V16A44 44 0 1 1 36 60Z" fill={Y} fillOpacity={0.28} /><circle cx={80} cy={60} r={44} fill="none" stroke={W} strokeWidth={2.4} /><L d="M80 16v88M36 60h88" /><T x={136} y={30} s={15} c={Y}>3</T><L c={Y} w={1.8} d="M129 35h14" /><T x={136} y={49} s={15} c={Y}>4</T></>,
  pourcentage: <><L w={1.3} o={0.7} d={Array.from({ length: 11 }, (_, i) => `M${35 + i * 9} 15v90M35 ${15 + i * 9}h90`).join("")} /><path d="M35 15h27v90H35Z" fill={Y} fillOpacity={0.35} /><L c={Y} d="M35 15h27v90H35Z" /><T x={142} y={64} s={13} c={Y}>30 %</T></>,
  facteurs: <><T x={80} y={26} s={16}>60</T><L w={1.8} d="M74 32 58 46M86 32l16 14M50 64 40 78M60 64l8 14M98 64 90 78M110 64l10 14" /><T x={55} y={60} s={15}>6</T><T x={105} y={60} s={15}>10</T>{[[38, 2], [70, 3], [88, 2], [122, 5]].map(([x, v]) => <T key={x} x={x!} y={94} s={16} c={Y}>{v}</T>)}</>,
  puissances: <><T x={80} y={42} s={24}>2<tspan dy={-9} fontSize={15} fill={Y}>5</tspan></T><T x={80} y={72} s={14}>2 × 2 × 2 × 2 × 2</T><T x={80} y={98} s={16} c={Y}>= 32</T></>,
  proportion: <><L w={1.8} d="M22 34h116v52H22ZM22 60h116M58 34v52M98 34v52" /><T x={40} y={52}>2</T><T x={78} y={52}>5</T><T x={118} y={52}>8</T><T x={40} y={78}>300</T><T x={78} y={78}>750</T><T x={118} y={78} c={Y}>?</T><L c={Y} d="M146 42q10 18 0 36m0-7 0 7 7-2" /></>,
  balance: <><L d="M80 24v72M60 100h40M34 40h92M34 40 20 70h28ZM126 40l-14 30h28Z" /><L c={Y} fill="none" d="M24 58h10v10H24ZM35 58h10v10H35Z" /><T x={29} y={67} s={9} c={Y}>x</T><T x={40} y={67} s={9} c={Y}>x</T>{[116, 125, 134].map((x) => <Dot key={x} x={x} y={65} r={3.8} c={B} />)}<Dot x={121} y={57.5} r={3.8} c={B} /></>,
  carres: <><path d="M36 14h88v92H36Z" fill="none" stroke={W} strokeWidth={2.4} /><path d="M36 14h52v36H36Z" fill={B} fillOpacity={0.22} /><path d="M36 50h52v56H36ZM88 50h36v56H88Z" fill={B} fillOpacity={0.22} /><path d="M88 14h36v36H88Z" fill="var(--color-tableau)" stroke={Y} strokeWidth={2.4} strokeDasharray="4 4" /><T x={106} y={37} s={14} c={Y}>b²</T><T x={66} y={74} s={15}>a² − b²</T><T x={22} y={64} s={12}>a</T><T x={136} y={36} s={12} c={Y}>b</T></>,
  aire: <><path d="M26 26h66v54H26Z" fill={B} fillOpacity={0.22} /><path d="M92 26h40v54H92Z" fill={Y} fillOpacity={0.28} /><L d="M26 26h106v54H26ZM92 26v54" /><T x={16} y={58}>a</T><T x={59} y={98}>b</T><T x={112} y={98}>c</T><T x={59} y={58} c={B}>ab</T><T x={112} y={58} c={Y}>ac</T></>,
  mesures: <><L w={1.8} d={`M18 66h124v26H18Z${Array.from({ length: 13 }, (_, i) => `M${24 + i * 9.3} 66v${i % 5 ? 6 : 11}`).join("")}`} /><T x={26} y={89} s={9}>0</T><T x={71} y={89} s={9}>5</T><T x={117} y={89} s={9}>10</T><L c={Y} w={3} d="M24 44h65.1" /><L c={Y} d="M24 38v12M89.1 38v12" /><T x={56} y={34} c={Y}>7 cm</T></>,

  // ── fonctions ──
  affine: <><Axes ox={52} oy={84} /><L c={Y} w={2.8} d={curve((x) => 0.5 * x + 1, -2, 5, 52, 84, 18)} /><L c={R} dash="1 4.5" d="M88 48h36V30" /><T x={106} y={62} s={11} c={R}>2</T><T x={132} y={43} s={11} c={R}>1</T><Dot x={52} y={66} /></>,
  parabole: <><Axes ox={44} oy={80} /><L c={Y} w={2.8} d={curve((x) => x * x - 4 * x + 3, -0.55, 4.55, 44, 80, 20, 13)} /><Dot x={64} y={80} c={W} /><Dot x={104} y={80} c={W} /><Dot x={84} y={93} c={R} /><L w={1.4} dash="2 4" d="M84 20v84" /></>,
  repere: <><Axes ox={60} oy={76} /><L w={1.3} dash="2 4" d="M114 76V40H60" /><Dot x={114} y={40} /><T x={124} y={34} c={Y}>A</T><T x={114} y={92} s={11}>3</T><T x={48} y={44} s={11}>2</T><Dot x={42} y={94} c={B} /><T x={32} y={90} c={B}>B</T></>,
  limite: <><Axes ox={64} oy={72} /><L c={R} w={1.6} dash="4 4" d="M64 14v94M14 50h134" /><L c={Y} w={2.8} d={curve((x) => 1 / x + 1, 0.62, 3.750, 64, 72, 22)} /><L c={Y} w={2.8} d={curve((x) => 1 / x + 1, -2.2, -0.39, 64, 72, 22)} /></>,
  derivee: <><Axes ox={30} oy={96} /><L w={2.8} d={curve((x) => 0.250 * x * x + 0.5, 0, 4.350, 30, 96, 24, 15)} /><L c={Y} d={curve((x) => 1.250 * (x - 2.5) + 2.0625, 1, 4.6, 30, 96, 24, 15)} /><Dot x={90} y={65.060} c={R} /><T x={82} y={56} c={R}>M</T></>,
  integrale: <><path d={`${curve((x) => 0.5 * Math.sin(1.1 * x) + 2, 1, 4, 24, 98, 26)}L128 98L50 98Z`} fill={Y} fillOpacity={0.3} /><Axes ox={24} oy={98} /><L c={Y} w={2.8} d={curve((x) => 0.5 * Math.sin(1.1 * x) + 2, 0, 4.6, 24, 98, 26)} /><L w={1.8} d="M50 98V34.400M128 98V58.4" /><T x={50} y={112} s={11}>a</T><T x={128} y={112} s={11}>b</T></>,
  exponentielle: <><Axes ox={62} oy={78} /><L w={1.3} dash="3 4" d="M36 104 134 6" o={0.6} /><L c={Y} w={2.8} d={curve(Math.exp, -2.7, 1.180, 62, 78, 18)} /><L c={B} w={2.8} d={curve(Math.log, 0.215, 4.4, 62, 78, 18)} /><T x={98} y={22} s={11} c={Y}>exp</T><T x={136} y={44} s={11} c={B}>ln</T></>,
  suite: <><Axes ox={24} oy={100} />{[0, 1, 2, 3, 4].map((k) => { const x = 40 + k * 23, h = 10 * 1.6 ** k; return <g key={k}><L w={1.3} dash="2 3" d={`M${x} 100V${n(100 - h)}`} /><Dot x={x} y={n(100 - h)} /></g>; })}<T x={40} y={114} s={10}>u₀</T><T x={63} y={114} s={10}>u₁</T><T x={86} y={114} s={10}>u₂</T></>,
  intervalle: <><NumberLine y={62} from={-2} step={1} count={6} x={25} gap={22} /><L c={Y} w={5} d="M47 62h66" /><L c={Y} w={3} d="M53 50h-6v24h6M119 50h-6v24h6" /><T x={80} y={38} c={Y}>[ −1 ; 2 [</T></>,
  graphe: <><L w={2} d="M40 34 80 20 122 40 112 92 52 96ZM40 34l72 58M122 40 52 96" />{[[40, 34], [80, 20], [122, 40], [112, 92], [52, 96]].map(([x, y], i) => <Dot key={i} x={x!} y={y!} r={6.5} c={i === 1 ? Y : B} />)}</>,

  // ── géométrie ──
  triangle: <><path d="M36 92h80V32Z" fill="none" /><L d="M36 92h80V32Z" /><L w={1.8} c={R} d="M106 92V82h10" /><T x={76} y={108}>4</T><T x={127} y={66}>3</T><T x={68} y={56} c={Y}>5</T></>,
  thales: <><L d="M80 14 28 104h104Z" /><L c={Y} w={2.8} d="M52.3 62h55.4" /><T x={80} y={10} s={10}>A</T><T x={42} y={62} c={Y}>M</T><T x={118} y={62} c={Y}>N</T><T x={18} y={108}>B</T><T x={142} y={108}>C</T></>,
  angle: <><L d="M30 92h100M30 92 104 30" /><L c={Y} d="M66 92a36 36 0 0 0-8.4-23.1" /><T x={82} y={80} c={Y}>40°</T><T x={20} y={98}>O</T></>,
  trigonometrie: <><circle cx={80} cy={60} r={44} fill="none" stroke={W} strokeWidth={2.2} /><Axes ox={80} oy={60} x0={26} x1={138} y0={112} y1={6} /><L c={Y} d="M80 60 102 21.9" /><L c={B} dash="2 4" d="M102 21.900V60" /><L c={R} dash="2 4" d="M102 21.900H80" /><Dot x={102} y={21.9} /><L c={Y} w={1.8} d="M94 60a14 14 0 0 0-7-12.1" /><T x={106} y={74} s={10} c={B}>cos</T><T x={66} y={26} s={10} c={R}>sin</T></>,
  solide: <><L d="M42 40h54v54H42ZM42 40l22-20h54L96 40M118 20v54L96 94" /><L w={1.6} dash="3 4" d="M64 20v54h54M64 74 42 94" /><L c={Y} dash="5 4" d="M42 94 118 20" /></>,
  vecteurs: <><Arrow x1={30} y1={92} x2={96} y2={76} c={B} /><Arrow x1={30} y1={92} x2={60} y2={36} c={R} /><L w={1.5} dash="3 4" d="M96 76 126 20M60 36l66-16" /><Arrow x1={30} y1={92} x2={126} y2={20} w={3} /><T x={68} y={98} c={B}>u</T><T x={34} y={60} c={R}>v</T><T x={130} y={62} c={Y}>u + v</T></>,
  complexes: <><Axes ox={44} oy={88} /><L c={Y} w={2.8} d="M44 88 116 36" /><Dot x={116} y={36} /><L w={1.3} dash="2 4" d="M116 36v52M116 36H44" /><L c={R} d="M70 88a26 26 0 0 0-4.9-15.2" /><T x={80} y={82} s={11} c={R}>θ</T><T x={74} y={56} c={Y}>|z|</T><T x={128} y={32}>z</T><T x={34} y={40} s={11}>i b</T><T x={116} y={104} s={11}>a</T></>,
  conique: <><Axes ox={80} oy={60} /><ellipse cx={80} cy={60} rx={56} ry={34} fill="none" stroke={Y} strokeWidth={2.8} /><L c={B} d="M35.5 60 108 30.5 124.5 60" /><Dot x={35.5} y={60} c={R} /><Dot x={124.5} y={60} c={R} /><Dot x={108} y={30.5} /></>,
  matrice: <><L d="M50 22H38v76h12M110 22h12v76h-12" /><T x={62} y={52} s={19} c={Y}>1</T><T x={98} y={52} s={19}>2</T><T x={62} y={86} s={19}>0</T><T x={98} y={86} s={19} c={Y}>3</T></>,
  ensembles: <><path d="M80 32.500a32 32 0 0 1 0 55 32 32 0 0 1 0-55Z" fill={Y} fillOpacity={0.4} /><circle cx={63.6} cy={60} r={32} fill="none" stroke={W} strokeWidth={2.4} /><circle cx={96.4} cy={60} r={32} fill="none" stroke={B} strokeWidth={2.4} /><T x={26} y={34}>A</T><T x={134} y={34} c={B}>B</T></>,

  // ── données ──
  statistiques: <><L w={1.8} d="M24 100h118" />{[[34, 34], [56, 58], [78, 74], [100, 46], [122, 22]].map(([x, h]) => <path key={x} d={`M${x} 100V${100 - h!}h14V100`} fill={B} fillOpacity={0.35} stroke={W} strokeWidth={2} />)}<L c={Y} dash="5 4" d="M22 53h122" /><T x={151} y={57} c={Y}>x</T><L c={Y} w={1.4} d="M147.5 46.500h7" /></>,
  probabilites: <><L d="M24 60 70 32M24 60 70 88M86 28l42-14M86 32l42 14M86 84l42-10M86 90l42 14" /><T x={78} y={35} c={Y}>A</T><T x={78} y={95}>A</T><L w={1.4} d="M74 83h8" /><T x={138} y={18} s={11} c={Y}>B</T><T x={138} y={51} s={11}>B</T><L w={1.4} d="M134.5 40h7" /><T x={138} y={78} s={11}>B</T><T x={138} y={109} s={11}>B</T><L w={1.4} d="M134.5 98h7" /><T x={42} y={40} s={10} c={R}>0,3</T><T x={42} y={86} s={10} c={R}>0,7</T></>,
  argent: <><L w={1.8} d="M30 100h108" />{[0, 1, 2, 3].map((k) => <g key={k}><path d={`M${38 + k * 25} 100V${n(70 - 9 * k)}h16V100`} fill="none" stroke={W} strokeWidth={2} />{k ? <path d={`M${38 + k * 25} ${n(70 - 9 * k)}h16v${9 * k}h-16Z`} fill={Y} fillOpacity={0.55} /> : null}</g>)}<T x={46} y={114} s={11}>C₀</T><T x={71} y={114} s={11}>C₁</T><T x={96} y={114} s={11}>C₂</T><T x={121} y={114} s={11}>C₃</T><T x={56} y={30} s={12} c={Y}>Cₙ = C₀(1 + n·t)</T></>,

  // ── physique ──
  mouvement: <><L w={1.6} d="M16 84h130" />{[24, 34, 50, 72, 100, 134].map((x, i) => <Dot key={x} x={x} y={76} r={5} c={i === 5 ? Y : W} />)}<Arrow x1={72} y1={56} x2={94} y2={56} c={B} /><Arrow x1={100} y1={56} x2={140} y2={56} /><T x={82} y={44} s={11} c={B}>v₁</T><T x={120} y={44} s={11} c={Y}>v₂</T><T x={80} y={104} s={11}>Δt = 1 s</T></>,
  projectile: <><L w={1.6} d="M16 100h132" /><L c={W} dash="1 5" w={3} d={curve((x) => 1.9 * x - 0.4 * x * x, 0, 4.750, 24, 100, 24, 30)} /><Arrow x1={24} y1={100} x2={52} y2={62} /><T x={36} y={60} c={Y}>v₀</T><Arrow x1={81} y1={32.3} x2={81} y2={62} c={R} /><T x={92} y={58} c={R}>P</T></>,
  forces: <><L d="M18 104h124L142 42Z" /><g transform="rotate(-26.6 80 73)"><path d="M66 45h28v28H66Z" fill="none" stroke={W} strokeWidth={2.4} /></g><Arrow x1={74} y1={60} x2={74} y2={100} c={R} /><Arrow x1={74} y1={60} x2={58} y2={28} /><T x={84} y={98} c={R}>P</T><T x={48} y={34} c={Y}>R</T></>,
  pendule: <><L d="M50 14h60M80 14 112 80" /><L w={1.5} dash="3 4" d="M80 14v76" /><L w={1.5} dash="2 4" d="M42 78.500a75 75 0 0 0 76-0" o={0.8} /><circle cx={112} cy={80} r={9} fill={Y} /><L c={R} d="M80 44a30 30 0 0 0 13.1-3" /><T x={92} y={58} s={11} c={R}>θ</T><T x={106} y={42} s={11}>ℓ</T></>,
  ressort: <><L d="M56 12h48M80 12v8l10 4-20 7 20 7-20 7 20 7-20 7 20 7-10 4v6" /><path d="M66 76h28v22H66Z" fill="none" stroke={W} strokeWidth={2.4} /><T x={80} y={92} s={12}>m</T><Arrow x1={116} y1={20} x2={116} y2={76} /><T x={128} y={52} c={Y}>x</T></>,
  levier: <><L d="M18 72h124M66 72l-12 24h24Z" /><path d="M20 50h24v22H20Z" fill="none" stroke={W} strokeWidth={2.4} /><Arrow x1={32} y1={76} x2={32} y2={108} c={R} /><Arrow x1={134} y1={36} x2={134} y2={68} /><T x={44} y={104} c={R}>P</T><T x={122} y={42} c={Y}>F</T></>,
  circuit: <><L d="M66 26H26v70h34M100 96h34V26H92" /><L w={2.8} d="M66 14v24M74 20v12" /><L d="M74 26h18" /><circle cx={80} cy={96} r={13} fill="none" stroke={Y} strokeWidth={2.6} /><L c={Y} d="m71 87 18 18M89 87l-18 18M60 96h7M93 96h7" /><Arrow x1={134} y1={50} x2={134} y2={72} c={R} /><T x={122} y={66} c={R}>I</T></>,
  condensateur: <><L d="M20 60h50M90 60h50" /><L w={3.2} d="M70 28v64M90 28v64" />{[38, 52, 68, 82].map((y) => <g key={y}><T x={60} y={y + 4} c={R}>+</T><T x={101} y={y + 4} c={B}>−</T></g>)}</>,
  charges: <><L w={1.8} o={0.85} d="M44 60h72M44 60q36-34 72 0M44 60q36 34 72 0M44 60Q80-20 116 60M44 60Q80 140 116 60" /><circle cx={40} cy={60} r={12} fill="var(--color-tableau)" stroke={R} strokeWidth={2.6} /><circle cx={120} cy={60} r={12} fill="var(--color-tableau)" stroke={B} strokeWidth={2.6} /><T x={40} y={65} s={16} c={R}>+</T><T x={120} y={65} s={16} c={B}>−</T></>,
  aimant: <><path d="M52 50h28v20H52Z" fill={R} fillOpacity={0.5} stroke={W} strokeWidth={2.2} /><path d="M80 50h28v20H80Z" fill={B} fillOpacity={0.4} stroke={W} strokeWidth={2.2} /><T x={66} y={65}>N</T><T x={94} y={65}>S</T><L w={1.8} c={Y} d="M52 56C10 30 40 14 80 14s70 16 28 42M52 64c-42 26-12 42 28 42s70-16 28-42M52 52c-18-18 6-24 28-24s46 6 28 24M52 68c-18 18 6 24 28 24s46-6 28-24M76 11l7 3-7 3M76 103l7 3-7 3" /></>,
  onde: <><Axes ox={18} oy={60} /><L c={Y} w={2.8} d={curve((x) => Math.sin(x), 0, 11.6, 18, 60, 10.5, 28)} /><L c={R} d="M34.5 22h66M34.5 17v10M100.5 17v10" /><T x={67} y={15} c={R}>λ</T></>,
  lentille: <><L w={1.5} d="M10 60h140" /><L c={B} w={2.6} d="M80 14v92M75 21l5-7 5 7M75 99l5 7 5-7" /><Arrow x1={34} y1={60} x2={34} y2={34} c={R} /><L c={Y} w={2} d="M34 34h46l60 60M34 34l106 60" /><Arrow x1={140} y1={60} x2={140} y2={92} c={R} /><Dot x={106} y={60} c={W} r={3} /><T x={108} y={52} s={10}>F′</T></>,
  miroir: <><L w={3} d="M20 92h120" /><L w={1.5} d={Array.from({ length: 12 }, (_, i) => `M${26 + i * 10} 100l6-8`).join("")} /><L w={1.5} dash="3 4" d="M80 92V20" /><Arrow x1={34} y1={32} x2={78} y2={90} /><Arrow x1={80} y1={92} x2={126} y2={32} /><L c={R} d="M80 62a30 30 0 0 0-18.2 6.100M80 62a30 30 0 0 1 18.2 6.1" /><T x={68} y={56} s={11} c={R}>i</T><T x={92} y={56} s={11} c={R}>r</T></>,
  prisme: <><L d="M74 18 34 94h80Z" /><L d="M8 78 54 56" /><L w={1.8} d="M54 56 92 54" /><L c={R} d="M92 54 150 62" /><L c={Y} d="M93 55 148 74" /><L c={B} d="M95 57 144 88" /></>,
  thermometre: <><path d="M70 18a8 8 0 0 1 16 0v56a15 15 0 1 1-16 0Z" fill="none" stroke={W} strokeWidth={2.4} /><circle cx={78} cy={86} r={9} fill={R} /><L c={R} w={5} d="M78 84V46" /><L w={1.8} d="M92 24h8M92 36h5M92 48h8M92 60h5M92 72h8" /><T x={114} y={52} s={11} a="start">37 °C</T><T x={114} y={28} s={11} a="start">39 °C</T></>,
  pression: <><L d="M46 20v62a16 16 0 0 0 16 16h36a16 16 0 0 0 16-16V20M66 20v54a6 6 0 0 0 6 6h16a6 6 0 0 0 6-6V20" /><path d="M46 60h20v14a6 6 0 0 0 6 6h16a6 6 0 0 0 6-6V38h20v44a16 16 0 0 1-16 16H62a16 16 0 0 1-16-16Z" fill={B} fillOpacity={0.35} /><L c={Y} d="M130 38v22M126 38h8M126 60h8" /><T x={144} y={54} c={Y}>h</T></>,
  energie: <><L w={1.6} d="M20 104h124" /><L w={2.4} d="M24 26q28 0 44 44t40 30h34" /><Dot x={27} y={18} r={6} /><Dot x={122} y={92} r={6} c={B} /><T x={52} y={22} s={11} c={Y}>Ep</T><T x={122} y={78} s={11} c={B}>Ec</T></>,
  oscilloscope: <><L d="M22 16h116v88H22Z" /><L w={1} o={0.5} d="M22 38h116M22 60h116M22 82h116M51 16v88M80 16v88M109 16v88" /><L c={Y} w={2.8} d={curve((x) => Math.sin(x), 0, 12.560, 22, 60, 9.236, 30)} /></>,
  dessin: <><L d="M22 20h44v30H22ZM22 20l12 0v14H22M22 70h44v30H22ZM22 85h44M94 20h34v30H94ZM94 34h34" /><L w={1.3} dash="2 4" d="M66 20h28M66 50h28M22 50v20M66 50v20" /><L c={Y} d="M94 100V70h34Z" /></>,

  // ── chimie ──
  molecule: <><L w={4} d="M80 50 48 82M80 50l32 32" /><circle cx={80} cy={46} r={20} fill="var(--color-tableau)" stroke={R} strokeWidth={2.8} /><circle cx={44} cy={86} r={14} fill="var(--color-tableau)" stroke={W} strokeWidth={2.4} /><circle cx={116} cy={86} r={14} fill="var(--color-tableau)" stroke={W} strokeWidth={2.4} /><T x={80} y={52} s={16} c={R}>O</T><T x={44} y={91} s={13}>H</T><T x={116} y={91} s={13}>H</T></>,
  atome: <><circle cx={80} cy={60} r={9} fill={R} /><circle cx={80} cy={60} r={24} fill="none" stroke={W} strokeWidth={1.8} /><circle cx={80} cy={60} r={44} fill="none" stroke={W} strokeWidth={1.8} />{ring(80, 60, 24, 2).map(([x, y]) => <Dot key={x} x={x} y={y} c={B} />)}{ring(80, 60, 44, 6, 0.5).map(([x, y], i) => <Dot key={i} x={x} y={y} c={B} />)}</>,
  classification: <><L w={1.6} d="M18 20h12v12H18ZM130 20h12v12h-12ZM18 32h24v24H18ZM30 32v24M18 44h24M82 32h60v24H82ZM94 32v24M106 32v24M118 32v24M130 32v24M82 44h60M18 56h124v36H18ZM18 68h124M18 80h124M30 56v36M42 56v36M54 56v36M66 56v36M78 56v36M90 56v36M102 56v36M114 56v36M126 56v36" /><path d="M18 20h12v72H18Z" fill={Y} fillOpacity={0.4} /><path d="M130 20h12v72h-12Z" fill={B} fillOpacity={0.4} /></>,
  dosage: <><L d="M80 8v44M74 8h14v40H74ZM70 48h22M81 48v10" o={1} /><L w={1.3} d="M74 16h6M74 24h6M74 32h6M74 40h6" /><path d="M76 66l0 8M70 66h22M74 66v10L54 104a4 4 0 0 0 3 6h48a4 4 0 0 0 3-6L88 76V66" fill="none" stroke={W} strokeWidth={2.4} strokeLinejoin="round" /><path d="M62 94h38l6 10a3 3 0 0 1-2 4H58a3 3 0 0 1-2-4Z" fill={R} fillOpacity={0.5} /><Dot x={81} y={62} r={2.6} c={Y} /></>,
  becher: <><path d="M50 58h60v36a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6Z" fill={B} fillOpacity={0.35} /><L d="M44 20h6v74a6 6 0 0 0 6 6h48a6 6 0 0 0 6-6V20h6" /><L w={1.5} d="M50 44h10M50 58h14M50 72h10M50 86h14" /><Dot x={82} y={74} r={3} /><Dot x={94} y={84} r={3} /><Dot x={78} y={90} r={3} /></>,
  reaction: <><T x={34} y={52} s={14}>2 H₂</T><T x={62} y={52} s={14}>+</T><T x={82} y={52} s={14}>O₂</T><Arrow x1={52} y1={70} x2={108} y2={70} /><T x={80} y={98} s={16} c={Y}>2 H₂O</T></>,
  carbone: <><L d={`M${ring(80, 60, 36, 6, Math.PI / 6).map(([x, y]) => `${x} ${y}`).join("L")}Z`} /><circle cx={80} cy={60} r={21} fill="none" stroke={Y} strokeWidth={2.4} /><L d="M80 24V8" /><T x={80} y={64} s={11}>C₆H₆</T></>,
  pile: <><path d="M26 58h108v44H26Z" fill={B} fillOpacity={0.25} /><L d="M26 40v62h108V40" /><L w={4.5} d="M54 26v62" c={W} /><L w={4.5} d="M106 26v62" c={Y} /><L w={1.8} d="M54 26V12h18M106 26V12H88" /><circle cx={80} cy={12} r={8} fill="none" stroke={W} strokeWidth={2} /><T x={80} y={16} s={10}>V</T><T x={42} y={34} c={B}>−</T><T x={120} y={34} c={R}>+</T></>,
  cinetique: <><Axes ox={28} oy={98} /><L c={Y} w={2.8} d={curve((x) => 2.6 * (1 - Math.exp(-1.1 * x)), 0, 4.3, 28, 98, 26)} /><L c={B} w={2.8} d={curve((x) => 2.6 * Math.exp(-1.1 * x), 0, 4.3, 28, 98, 26)} /><T x={144} y={112} s={11}>t</T></>,
  gaz: <><L d="M30 18h100v84H30Z" />{[[48, 36], [76, 30], [110, 42], [62, 62], [92, 68], [118, 84], [46, 88], [80, 92]].map(([x, y], i) => <g key={i}><Dot x={x!} y={y!} r={4.5} c={i % 3 ? W : Y} /><L w={1.5} o={0.8} d={`M${x! + 5} ${y! - 4}l7-6`} /></g>)}</>,
  cristal: <><L w={1.6} d="M44 34h72v60H44ZM80 34v60M44 64h72M44 34l18-16h72l-18 16M134 18v60l-18 16" />{[[44, 34], [80, 34], [116, 34], [44, 64], [80, 64], [116, 64], [44, 94], [80, 94], [116, 94]].map(([x, y], i) => <Dot key={i} x={x!} y={y!} r={i % 2 ? 4.5 : 6.5} c={i % 2 ? Y : B} />)}</>,
  filtration: <><L d="M50 16h60L84 52v18h-8V52Z" /><L c={Y} w={2} d="M58 22h44L80 50Z" /><L d="M58 78v22a6 6 0 0 0 6 6h32a6 6 0 0 0 6-6V78" /><path d="M58 90h44v10a6 6 0 0 1-6 6H64a6 6 0 0 1-6-6Z" fill={B} fillOpacity={0.45} /><Dot x={80} y={80} r={2.6} c={B} /></>,

  // ── sciences du primaire ──
  /** Le cœur vu en coupe : le sang bleu entre à droite du corps (à gauche du dessin), le sang rouge part à gauche. */
  coeur: <><path d="M80 34c-9-14-40-12-40 14 0 24 26 40 40 56 14-16 40-32 40-56 0-26-31-28-40-14Z" fill="none" stroke={W} strokeWidth={2.6} strokeLinejoin="round" /><path d="M76 42c-10-10-28-6-28 8 0 16 16 28 28 40Z" fill={B} fillOpacity={0.4} /><path d="M84 42c10-10 28-6 28 8 0 16-16 28-28 40Z" fill={R} fillOpacity={0.45} /><L w={1.8} d="M80 34v66M50 58h24M86 58h24" /><Arrow x1={62} y1={12} x2={62} y2={30} c={B} /><Arrow x1={98} y1={30} x2={98} y2={10} c={R} /></>,
  /** Se laver les mains avec du savon et de l'eau : le premier geste contre les maladies. */
  sante: <><L d="M80 14c14 20 26 33 26 50a26 26 0 0 1-52 0c0-17 12-30 26-50Z" /><path d="M56 62h48a24 24 0 0 1-48 0Z" fill={B} fillOpacity={0.35} /><L c={Y} w={7} d="M80 52v26M67 65h26" /><circle cx={34} cy={88} r={8} fill="none" stroke={W} strokeWidth={1.8} /><circle cx={48} cy={102} r={5} fill="none" stroke={W} strokeWidth={1.8} /><circle cx={126} cy={92} r={9} fill="none" stroke={W} strokeWidth={1.8} /></>,
  /** Une plante entière : racines sous le sol, tige, feuilles et fleur. */
  plante: <><L w={1.6} dash="3 4" d="M22 80h116" /><L d="M80 80V34M80 66c-6-12-18-15-30-13 3 11 15 17 30 13ZM80 54c6-12 18-15 30-13-3 11-15 17-30 13Z" /><L w={1.8} c={B} d="M80 80v26M80 86c-6 4-12 8-15 16M80 88c6 4 13 7 16 15M80 95c-4 3-6 6-7 11" />{ring(80, 24, 9, 5).map(([x, y]) => <circle key={x} cx={x} cy={y} r={5.5} fill="none" stroke={R} strokeWidth={2} />)}<Dot x={80} y={24} r={4.5} /></>,
  /** Un volcan coupé en deux : chambre magmatique, cheminée, cratère. */
  volcan: <><L d="M14 84h20L68 34h24l34 50h20" /><path d="M58 96a22 11 0 0 0 44 0 22 11 0 0 0-44 0Z" fill={R} fillOpacity={0.55} stroke={R} strokeWidth={2} /><L c={R} w={6} d="M80 86V40" /><L c={Y} d="M80 26V10M70 28 60 14M90 28l10-14" /><L c={R} w={2.6} d="M91 36l14 20 4 14" /></>,
  /** Des sillons et de jeunes plants de maïs, à écart régulier. */
  semis: <><L w={1.8} d="M12 92q12-12 24 0t24 0 24 0 24 0 24 0 16-8" /><L w={1.4} o={0.7} d="M12 106h136" />{[36, 84, 132].map((x) => <L key={x} d={`M${x} 92V62M${x} 78q-4-14-16-16M${x} 72q4-14 16-16`} />)}<circle cx={132} cy={22} r={9} fill={Y} /><L c={Y} w={1.8} d="M36 28v14m-3-4 3 4 3-4M60 18v14m-3-4 3 4 3-4" /></>,

  // ── lettres, histoire, géographie… du primaire ──
  /** Une phrase et ses deux groupes : le sujet, puis le groupe du verbe. */
  phrase: <><T x={46} y={52} s={15}>Awa</T><T x={104} y={52} s={15}>lit un conte.</T><L c={B} d="M28 62v6h36v-6" /><L c={Y} d="M72 62v6h66v-6" /><T x={46} y={88} s={11} c={B}>sujet</T><T x={105} y={88} s={11} c={Y}>groupe du verbe</T></>,
  /** Un verbe et ses terminaisons. */
  conjugaison: <><T x={62} y={32} s={14} a="end">je chant</T><T x={64} y={32} s={14} a="start" c={Y}>e</T><T x={62} y={62} s={14} a="end">tu chant</T><T x={64} y={62} s={14} a="start" c={Y}>es</T><T x={62} y={92} s={14} a="end">nous chant</T><T x={64} y={92} s={14} a="start" c={Y}>ons</T><L w={1.6} o={0.6} d="M94 18v82" /><T x={124} y={64} s={12} c={B}>présent</T></>,
  /** Un livre ouvert et la phrase que l'on suit. */
  lecture: <><L d="M80 30C66 20 46 18 22 20v72c24-2 44 0 58 10 14-10 34-12 58-10V20c-24-2-44 0-58 10ZM80 30v72" /><L w={1.8} o={0.7} d="M34 36q18-1 34 5M34 50q18-1 34 5M34 78q18-1 34 5M92 41q16-6 34-5M92 55q16-6 34-5M92 69q16-6 34-5" /><L w={3.2} c={Y} d="M34 64q18-1 34 5" /></>,
  /** Une frise : les siècles se suivent, un événement s'y place. */
  frise: <><L d="M12 72h134m-6-4 6 4-6 4M34 66v12M74 66v12M114 66v12" /><T x={34} y={96} s={11}>1800</T><T x={74} y={96} s={11}>1900</T><T x={114} y={96} s={11}>2000</T><Dot x={98} y={72} r={4.5} /><L c={Y} w={1.8} d="M98 66V44" /><T x={98} y={36} s={13} c={Y}>1960</T></>,
  /** Une carte : les points cardinaux et l'échelle. */
  carte: <><L w={1.8} d="M24 22 56 14l40 10 40-10v78l-40 10-40-10-32 8ZM56 14v78M96 24v78" /><L c={Y} w={2.2} d="M116 62V38m-5 7 5-7 5 7" /><T x={116} y={78} s={12} c={Y}>N</T><L c={B} w={2} d="M30 40q14 8 20 24t42 14" /><L w={1.8} c={R} d="M64 40v-4M64 38h22M86 40v-4" /></>,
  /** L'urne : un bulletin, une voix. */
  vote: <><L d="M38 54h84v50H38ZM62 54h36" /><path d="M66 18h28v36H66Z" fill="var(--color-tableau)" stroke={Y} strokeWidth={2.4} strokeLinejoin="round" /><L c={Y} d="m73 34 5 6 9-12" /><L w={4} d="M62 54h36" /></>,
  /** Une question et sa réponse, en anglais. */
  dialogue: <><L d="M14 14h84v32H44L32 58V46H14Z" /><T x={56} y={35} s={13}>How are you?</T><L c={Y} d="M66 66h80v30h-12v12l-12-12H66Z" /><T x={106} y={86} s={13} c={Y}>I am fine.</T></>,
  /** L'écran, le clavier et la souris. */
  ordinateur: <><L d="M34 14h78v52H34ZM73 66v10M54 76h38M26 88h84v16H26Z" /><L w={1.6} o={0.7} d="M34 94h60M34 99h60" /><L c={Y} d="M124 90a8 8 0 0 1 16 0v8a8 8 0 0 1-16 0ZM132 82v8" /><path d="m62 28 20 12-9 2-4 9Z" fill={Y} /></>,
  /** Les trois couleurs primaires et ce qu'elles donnent en se mélangeant. */
  couleurs: <><circle cx={64} cy={46} r={28} fill={R} fillOpacity={0.45} stroke={R} strokeWidth={2} /><circle cx={96} cy={46} r={28} fill={Y} fillOpacity={0.45} stroke={Y} strokeWidth={2} /><circle cx={80} cy={74} r={28} fill={B} fillOpacity={0.45} stroke={B} strokeWidth={2} /></>,
  /** Les couloirs d'une piste et la ligne d'arrivée. */
  piste: <><L d="M54 24h52a36 36 0 0 1 0 72H54a36 36 0 0 1 0-72Z" /><L w={1.8} o={0.8} d="M54 36h52a24 24 0 0 1 0 48H54a24 24 0 0 1 0-48Z" /><L w={1.6} o={0.6} d="M54 48h52a12 12 0 0 1 0 24H54a12 12 0 0 1 0-24Z" /><L c={Y} w={3.4} d="M100 72v24" /></>,

  // ── révisions et épreuve ──
  cartes: <><path d="M58 22 118 14l10 74-60 8Z" fill="none" stroke={W} strokeWidth={2} opacity={0.6} /><path d="M34 30h64v72H34Z" fill="var(--color-tableau)" stroke={W} strokeWidth={2.4} /><T x={66} y={60} s={14}>a² − b²</T><L w={1.5} d="M44 70h44" /><T x={66} y={90} s={17} c={Y}>?</T></>,
  etapes: <><T x={20} y={34} s={13} a="start">3x + 6 = 18</T><T x={20} y={64} s={13} a="start">3x = 12</T><T x={20} y={94} s={13} a="start" c={Y}>x = 4</T><L c={R} w={1.8} d="M112 30q14 12 0 26m1-7-1 7 7-1M112 60q14 12 0 26m1-7-1 7 7-1" /><T x={140} y={48} s={11} c={R}>− 6</T><T x={140} y={78} s={11} c={R}>÷ 3</T></>,
  malin: <><T x={80} y={34} s={16}>25 × 16</T><T x={80} y={64} s={16}>= 25 × 4 × 4</T><T x={80} y={96} s={19} c={Y}>= 400</T><L c={Y} w={1.8} d="M54 72h48" /></>,
  epreuve: <><path d="M44 12h72v96H44Z" fill="none" stroke={W} strokeWidth={2.4} /><L w={1.6} c={R} d="M58 12v96" /><T x={88} y={36} s={13} c={Y}>/ 20</T><L w={1.6} o={0.8} d="M66 52h40M66 64h40M66 76h30M66 88h36" /></>,
} satisfies Record<string, ReactNode>;

export type FigureName = keyof typeof FIGURES;
export const FIGURE_NAMES = Object.keys(FIGURES) as FigureName[];
export const figure = (name: FigureName): ReactNode => FIGURES[name];
