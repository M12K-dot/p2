import type { ReactNode } from "react";

/**
 * Vignettes des décors, dessinées à la main en SVG (320 × 160, aucune image à
 * télécharger). Le sujet tient dans le carré central : la même vignette sert en
 * bandeau et en petit carré sur téléphone. Aplats ndop, latérite, soleil, kola.
 */
const N9 = "var(--color-ndop-900)", N8 = "var(--color-ndop-800)", N7 = "var(--color-ndop-700)", N5 = "var(--color-ndop-500)", N3 = "var(--color-ndop-300)", N1 = "var(--color-ndop-100)";
const L7 = "var(--color-laterite-700)", L5 = "var(--color-laterite-500)", L3 = "var(--color-laterite-300)", S4 = "var(--color-soleil-400)", S3 = "var(--color-soleil-300)", K5 = "var(--color-kola-500)", C1 = "var(--color-craie)", C2 = "var(--color-craie-2)";

type Art = { sky: string; art: ReactNode };
const Ground = ({ y = 132, fill = L7, edge = L5 }: { y?: number; fill?: string; edge?: string }) => <><path d={`M0 ${y}h320v${160 - y}H0Z`} fill={fill} /><path d={`M0 ${y}h320v5H0Z`} fill={edge} /></>;
const Diamonds = ({ y, fill = N3, o = 0.16, step = 32 }: { y: number; fill?: string; o?: number; step?: number }) => <path d={Array.from({ length: Math.ceil(320 / step) + 1 }, (_, i) => `M${i * step} ${y - 9}l9 9-9 9-9-9Z`).join("")} fill={fill} opacity={o} />;

/** Carte à dos tissé. */
const Card = ({ x, y, a, face, children }: { x: number; y: number; a: number; face?: boolean; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <rect x="-24" y="-34" width="48" height="68" rx="8" fill={face ? C1 : N7} stroke={face ? S4 : N3} strokeWidth="3" />
    {children ?? <><path d="M0-22 14 0 0 22-14 0Z" fill="none" stroke={S4} strokeWidth="3" /><circle r="4" fill={L5} /><path d="M-17-27h8M9-27h8M-17 27h8M9 27h8" stroke={N3} strokeWidth="2.500" strokeLinecap="round" /></>}
  </g>
);

const ART: Record<string, Art> = {
  portes: { sky: N8, art: (
    <>
      <Diamonds y={18} /><Ground />
      {[52, 268].map((x) => <g key={x}><path d={`M${x - 30} 132V72a30 30 0 0 1 60 0v60Z`} fill={N9} /><path d={`M${x - 21} 132V74a21 21 0 0 1 42 0v58Z`} fill={N5} /><path d={`M${x} 53v79`} stroke={N9} strokeWidth="2.500" /></g>)}
      <path d="M118 132V66a42 42 0 0 1 84 0v66Z" fill={L5} /><path d="M130 132V68a30 30 0 0 1 60 0v64Z" fill={S3} /><path d="M130 132V68a30 30 0 0 1 4-15l22 13v66Z" fill={N7} />
      <circle cx="150" cy="98" r="3.500" fill={S4} /><path d="M190 132l26 28h-70l-10-28Z" fill={S3} opacity=".35" />
      <path d="M160 14l7 7-7 7-7-7Z" fill={S4} />
    </>) },
  loupe: { sky: L7, art: (
    <>
      <Diamonds y={18} fill={S4} o={0.2} /><path d="M0 128h320v32H0Z" fill="#6d2a0f" />
      <g transform="rotate(-6 150 84)"><rect x="104" y="22" width="92" height="118" rx="6" fill={C1} /><path d="M118 42h64M118 58h50M118 74h64M118 106h40M118 122h56" stroke={N3} strokeWidth="5" strokeLinecap="round" /><path d="M118 90h46" stroke={L5} strokeWidth="5" strokeLinecap="round" /></g>
      <circle cx="184" cy="88" r="33" fill={N1} fillOpacity=".55" stroke={N8} strokeWidth="9" /><path d="m208 112 32 32" stroke={N8} strokeWidth="13" strokeLinecap="round" /><path d="m172 76 24 24M196 76l-24 24" stroke={L5} strokeWidth="7" strokeLinecap="round" /><path d="M163 76a24 24 0 0 1 12-12" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
    </>) },
  paires: { sky: "var(--color-kola-700)", art: (
    <>
      <Diamonds y={20} fill={S3} o={0.18} /><Diamonds y={144} fill={S3} o={0.18} />
      <g transform="translate(108 80) rotate(-8)"><rect x="-32" y="-46" width="64" height="92" rx="12" fill={C1} /><circle r="19" fill={S4} /><path d="M0-19a19 19 0 0 1 0 38Z" fill={L5} /></g>
      <g transform="translate(212 80) rotate(8)"><rect x="-32" y="-46" width="64" height="92" rx="12" fill={C1} /><circle r="19" fill={S4} /><path d="M0-19a19 19 0 0 1 0 38Z" fill={L5} /></g>
      <path d="M144 80c10-14 22 14 32 0" stroke={S4} strokeWidth="6" fill="none" strokeLinecap="round" />
    </>) },
  forge: { sky: "#3a130c", art: (
    <>
      <circle cx="160" cy="116" r="86" fill={L7} opacity=".5" /><circle cx="160" cy="116" r="56" fill={L5} opacity=".55" /><Ground y={138} fill={N9} edge={N7} />
      <path d="M96 82h112c0 18-16 28-38 28v12l20 16h-68l18-16v-12c-26-2-44-10-44-28Z" fill={N8} /><path d="M96 82h112v7H96Z" fill={N3} />
      <path d="M132 72h52l-4 10h-48Z" fill={S4} /><g transform="rotate(-32 196 44)"><rect x="190" y="38" width="11" height="60" rx="4" fill={L3} transform="rotate(-58 196 44)" /><rect x="168" y="26" width="50" height="26" rx="5" fill={N3} /></g>
      <path d="M130 58l-9-16M150 52l-2-18M112 72 96 62" stroke={S3} strokeWidth="4" strokeLinecap="round" />
    </>) },
  marche: { sky: S3, art: (
    <>
      <circle cx="262" cy="36" r="18" fill={C1} opacity=".8" /><path d="M0 116c40-18 70-6 100-14s80-10 120 0 70 2 100 8v50H0Z" fill="var(--color-soleil-500)" opacity=".5" /><Ground y={138} />
      <path d="M100 60v80M220 60v80" stroke={L7} strokeWidth="6" /><path d="M84 62 100 28h120l16 34Z" fill={L5} />{[0, 1, 2].map((i) => <path key={i} d={`M${109 + i * 43} 62l${5 - i * 4}-34h20l${i * 4 + 1} 34Z`} fill={C1} />)}
      {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={95 + i * 21.700} cy="62" r="10.800" fill={i % 2 ? C1 : L5} />)}
      <path d="M92 104h136v36H92Z" fill={N7} /><path d="M92 104h136v7H92Z" fill={S4} />{[112, 134, 156].map((x) => <circle key={x} cx={x} cy="95" r="9" fill={K5} />)}<circle cx="123" cy="82" r="9" fill={K5} /><circle cx="145" cy="82" r="9" fill={K5} />
      <path d="M180 104l5-22h26l5 22Z" fill={L3} /><path d="M184 84c4-8 24-8 28 0Z" fill={C1} />
    </>) },
  pirogue: { sky: N5, art: (
    <>
      <circle cx="222" cy="44" r="22" fill={S4} /><path d="M0 84c50-20 90-24 130-10s110 8 190-8v30H0Z" fill="var(--color-kola-700)" /><path d="M0 92h320v68H0Z" fill={N7} />
      {[104, 128, 150].map((y, r) => <path key={y} d={Array.from({ length: 9 }, (_, i) => `M${i * 42 - (r % 2) * 20} ${y}q10-8 20 0t20 0`).join("")} stroke={N3} strokeWidth="3" fill="none" opacity={0.55 - r * 0.1} strokeLinecap="round" />)}
      <path d="M78 106c14 22 34 26 82 26s68-4 82-26c-22 8-50 10-82 10s-60-2-82-10Z" fill={L7} /><path d="M92 113c40 7 96 7 136 0" stroke={S4} strokeWidth="3.500" fill="none" strokeDasharray="8 6" />
      <circle cx="156" cy="68" r="11" fill="#4a2412" /><path d="M140 114c0-20 4-33 16-33s16 13 16 33Z" fill={S4} /><path d="M196 40 168 128" stroke={L3} strokeWidth="5" strokeLinecap="round" /><path d="M164 124l12 4-10 20-10-3Z" fill={L3} /><path d="M144 58c4-7 20-7 24 0Z" fill={L5} />
    </>) },
  mont: { sky: N3, art: (
    <>
      <path d="M0 128 60 74l40 28 44-40 60 50 50-34 66 50v32H0Z" fill={N5} opacity=".6" /><path d="M56 160 160 24l104 136Z" fill={N8} /><path d="M160 24l-27 35 13 9 12-11 12 13 15-13Z" fill={C1} /><path d="M160 24l104 136h-70l-26-92Z" fill={N9} opacity=".45" />
      <path d="M104 150c30-6 40-14 34-26s34-12 28-28 2-14 0-24" stroke={S4} strokeWidth="4" fill="none" strokeDasharray="2 8" strokeLinecap="round" />
      <path d="M160 26V4" stroke={C1} strokeWidth="3.500" strokeLinecap="round" /><path d="M161 4l20 6-20 7Z" fill={L5} /><path d="M112 150l15-22 15 22Z" fill={S4} /><path d="M122 150l5-9 5 9Z" fill={N9} />
      <path d="M22 44h34a9 9 0 0 0-10-12 13 13 0 0 0-24 6 6 6 0 0 0 0 6ZM258 34h38a9 9 0 0 0-12-11 13 13 0 0 0-24 5 6 6 0 0 0-2 6Z" fill={C1} opacity=".85" />
    </>) },
  tambours: { sky: L5, art: (
    <>
      <Diamonds y={18} fill={N9} o={0.16} /><Ground y={140} fill="#6d2a0f" edge={L7} />
      {[[92, 0.720], [228, 0.720], [160, 1]].map(([x, k]) => <g key={x} transform={`translate(${x} ${k === 1 ? 44 : 66}) scale(${k})`}><path d="M-36 0c2 26 12 40 14 100h44c2-60 12-74 14-100Z" fill={k === 1 ? N8 : L7} /><path d="m-32 8 20 84M-14 10l-6 60M14 10l6 60M32 8l-20 84M-14 10l20 82M14 10l-20 82" stroke={C2} strokeWidth="2.500" opacity=".8" /><ellipse rx="37" ry="13" fill={C1} stroke={S4} strokeWidth="5" /></g>)}
      <path d="M118 16l26 24M202 16l-26 24" stroke={C1} strokeWidth="6" strokeLinecap="round" /><circle cx="146" cy="42" r="5" fill={S4} /><circle cx="174" cy="42" r="5" fill={S4} />
    </>) },
  cartes: { sky: N8, art: (
    <>
      <Diamonds y={16} /><Diamonds y={146} />
      <Card x={86} y={86} a={-16} /><Card x={124} y={80} a={-7} /><Card x={236} y={88} a={16} />
      <Card x={182} y={76} a={5} face><text x="0" y="12" textAnchor="middle" fontSize="34" fontWeight="800" fill={N7} style={{ fontFamily: "var(--font-display)" }}>?</text></Card>
      <path d="M212 30l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill={S4} />
    </>) },
  danse: { sky: "var(--color-kola-600)", art: (
    <>
      <circle cx="160" cy="86" r="68" fill={S4} opacity=".22" /><Ground y={138} />
      {[[100, 0.800, L5], [220, 0.800, L5], [160, 1.050, S4]].map(([x, k, col]) => <g key={x as number} transform={`translate(${x} 138) scale(${k})`} stroke="#4a2412" strokeWidth="7" strokeLinecap="round" fill="none"><circle cx="0" cy="-94" r="11" fill="#4a2412" stroke="none" /><path d="M0-80v26M-1-74l-20-16M1-74l20-16M-6-30-14-2M6-30 16-6" /><path d="M-10-58h20l14 34h-48Z" fill={col as string} stroke="none" /><path d="M-20-26l-4 8M-10-25l-2 9M0-24v9M10-25l2 9M20-26l4 8" stroke={col as string} strokeWidth="4" /><path d="M-10-104c4-8 16-8 20 0" stroke={C1} strokeWidth="4" /></g>)}
    </>) },
  griot: { sky: "#4b1d3f", art: (
    <>
      <Diamonds y={18} fill={S4} o={0.2} /><Ground y={142} fill="#331229" edge={L7} />
      <path d="M168 18 152 112" stroke={L7} strokeWidth="9" strokeLinecap="round" /><circle cx="152" cy="106" r="38" fill={L5} /><circle cx="152" cy="106" r="38" fill="none" stroke={L3} strokeWidth="4" /><path d="M122 96a32 32 0 0 1 60 0Z" fill={C2} /><path d="M140 110h24" stroke={N9} strokeWidth="6" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${167 - i * 1.500} ${24 + i * 9} ${144 + i * 5} 110`} stroke={C1} strokeWidth="1.800" />)}
      <path d="M212 62c10 8 10 26 0 34M228 50c18 14 18 44 0 58M92 62c-10 8-10 26 0 34M76 50c-18 14-18 44 0 58" stroke={S4} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>) },
  atelier: { sky: N8, art: (
    <>
      <path d={[...Array.from({ length: 21 }, (_, i) => `M${i * 16} 0v160`), ...Array.from({ length: 11 }, (_, i) => `M0 ${i * 16}h320`)].join("")} stroke={N3} strokeWidth="1" opacity=".18" />
      <path d="M0 128h320M160 0v160" stroke={N3} strokeWidth="2" opacity=".35" />
      <path d="M96 24Q160 232 224 24" fill="none" stroke={S4} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 120 228 56" stroke={L3} strokeWidth="4" strokeLinecap="round" strokeDasharray="10 7" />
      <circle cx="160" cy="128" r="11" fill={S3} stroke={N9} strokeWidth="4" /><circle cx="160" cy="128" r="20" fill="none" stroke={S3} strokeWidth="2.500" opacity=".6" />
      <circle cx="208" cy="69.500" r="9" fill={C1} stroke={L5} strokeWidth="4" />
      <path d="M22 150V86l58 64Z" fill={C1} opacity=".92" /><path d="M32 140v-28l26 28Z" fill={N8} />
      <path d="M244 150a46 46 0 0 1 92 0Z" fill={L5} opacity=".9" /><path d="M262 150a28 28 0 0 1 56 0" fill="none" stroke={C1} strokeWidth="2.500" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${290 + 40 * Math.cos(Math.PI - (i * Math.PI) / 6)} ${150 - 40 * Math.sin((i * Math.PI) / 6)}l${-6 * Math.cos(Math.PI - (i * Math.PI) / 6)} ${6 * Math.sin((i * Math.PI) / 6)}`} stroke={C1} strokeWidth="2" />)}
    </>) },
  quete: { sky: "var(--color-kola-700)", art: (
    <>
      <Diamonds y={14} fill={S3} o={0.18} /><Diamonds y={148} fill={S3} o={0.18} />
      <g transform="rotate(-3 160 82)">
        <path d="M66 34q16-10 32 0t32 0 32 0 32 0 32 0 28-2v96q-14 10-28 2t-32 0-32 0-32 0-32 0-32 0Z" fill={C2} /><path d="M66 34q16-10 32 0t32 0v96q-16-8-32 0t-32 0Z" fill={C1} />
        <path d="M86 116c22-2 18-30 42-28s16 26 40 22 14-40 42-40 14-14 24-20" fill="none" stroke={L5} strokeWidth="5" strokeDasharray="2 10" strokeLinecap="round" />
        {[[86, 116], [128, 88], [168, 110], [206, 71]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="9" fill={i < 3 ? K5 : S4} stroke={C1} strokeWidth="3" />{i < 3 && <path d={`m${x! - 4} ${y}l3 3 5-6`} fill="none" stroke={C1} strokeWidth="2.500" strokeLinecap="round" />}</g>)}
        <path d="M100 58l10-16 10 16ZM114 60l8-13 8 13Z" fill={N5} /><path d="M176 52c4-6 10-6 14 0M190 48c4-6 10-6 14 0" fill="none" stroke={N3} strokeWidth="3" strokeLinecap="round" />
        <path d="M234 52V22" stroke={L7} strokeWidth="4" strokeLinecap="round" /><path d="M234 22l20 6-6 6 6 7-20 2Z" fill={L5} />
      </g>
    </>) },
  boss: { sky: N9, art: (
    <>
      <circle cx="160" cy="80" r="74" fill={N7} opacity=".6" /><Diamonds y={14} /><Diamonds y={148} />
      <path d="M104 142l12-66 18-38 26-18 26 18 18 38 12 66Z" fill={L5} /><path d="M160 20l26 18 18 38 12 66h-56Z" fill={L7} opacity=".45" />
      {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${152 + i * 13} 34 ${160 + i * 15} ${4 + Math.abs(i) * 6}l8 ${30 - Math.abs(i) * 4}Z`} fill={i % 2 ? S3 : S4} />)}
      <path d="M124 84l24-14 6 18ZM196 84l-24-14-6 18Z" fill={N9} /><circle cx="143" cy="80" r="4.500" fill={S4} /><circle cx="177" cy="80" r="4.500" fill={S4} /><path d="M160 84v20" stroke={N9} strokeWidth="5" strokeLinecap="round" />
      <rect x="138" y="112" width="44" height="17" rx="5" fill={C1} /><path d="M149 112v17M160 112v17M171 112v17" stroke={N9} strokeWidth="2.500" /><path d="M116 106h14M114 116h14M190 106h14M192 116h14" stroke={C1} strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </>) },
};

export function SceneArt({ scene, className }: { scene: string; className?: string }) {
  const a = ART[scene] ?? ART.portes!;
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <rect width="320" height="160" fill={a.sky} />{a.art}
    </svg>
  );
}
