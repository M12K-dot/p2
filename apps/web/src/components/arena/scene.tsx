import { cn } from "@/lib/cn";
import type { FighterView } from "@/server/arena/service";
import { Portrait } from "./portrait";

/**
 * L'arène vue de face : un bloc de pierre suspendu, ses combattants, et des morceaux qui
 * tombent à chaque assaut. Tout est du HTML et du SVG : net à toute taille, lisible par un
 * lecteur d'écran, sans moteur de jeu à télécharger.
 */
type Spot = { x: number; y: number; w: number };
/** Places sur la pierre, en % de la scène : deux ou trois rangs, les premiers devant et plus grands. */
export function spots(n: number): Spot[] {
  const rows: [count: number, y: number, w: number, spread: number][] =
    n <= 1 ? [[1, 76, 30, 0]] : n === 2 ? [[2, 76, 25, 46]] : n <= 4 ? [[n - 2, 54, 15, 34], [2, 80, 20, 54]] : n <= 8 ? [[n - 4, 50, 12.5, 56], [4, 79, 16, 72]]
      : [[Math.max(0, n - 11), 41, 10, 56], [5, 59, 11.5, 70], [6, 80, 13, 80]];
  // le premier de la liste au milieu du premier rang
  return rows.reverse().flatMap(([count, y, w, spread]) => {
    const xs = Array.from({ length: count }, (_, i) => 50 + (count > 1 ? -spread / 2 + (spread * i) / (count - 1) : 0));
    return xs.sort((a, b) => Math.abs(a - 50) - Math.abs(b - 50)).map((x) => ({ x, y, w }));
  });
}

const INK = "#0d1412";
/** Morceaux du bloc qui se détachent, un groupe par assaut perdu. */
const CHUNKS = [
  ["M22 158 62 138 70 150 44 172Z", "M338 158 300 138 290 150 316 172Z"],
  ["M62 138 108 128 112 140 70 150Z", "M300 138 252 128 248 140 290 150Z"],
  ["M44 172 70 150 112 178 92 186Z", "M316 172 290 150 248 178 268 186Z"],
] as const;

function Stone({ broken }: { broken: number }) {
  return (
    <svg viewBox="0 30 360 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      {/* traits de vitesse, vers le centre */}
      <g fill="#2c3a36">
        {Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * 2 * Math.PI + (i % 3) * 0.05, r = 95 + ((i * 47) % 60), d = 0.014 + (i % 4) * 0.007, p = (k: number, R: number) => `${(180 + R * Math.cos(k) * 1.35).toFixed(1)} ${(96 + R * Math.sin(k)).toFixed(1)}`; return <path key={i} d={`M${p(a, r)}L${p(a - d, 330)}L${p(a + d, 330)}Z`} />; })}
      </g>
      {/* rochers qui flottent */}
      <g fill="#3f514b" stroke={INK} strokeWidth="2" strokeLinejoin="round"><path d="M14 92 32 84 42 94 30 106Z" /><path d="M322 74 340 70 350 82 334 90Z" /><path d="M302 214 318 208 326 218 312 228Z" /><path d="M36 206 50 200 58 212 44 220Z" /></g>
      {/* dessous du bloc */}
      <path d="M22 158 44 172 92 186H268L316 172 338 158 322 184 288 204 262 200 240 222 206 210 180 236 152 210 122 222 100 202 74 206 40 184Z" fill="#2a3733" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M92 186 100 202 122 222 128 186ZM232 186 240 222 262 200 268 186Z" fill="#354641" />
      {/* dessus */}
      <path d="M22 158 62 138 108 128H252L300 138 338 158 316 172 268 186H92L44 172Z" fill="#c9cfc6" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M22 158 44 172 92 186H268L316 172 338 158 336 163 316 179 268 193H92L44 179 24 163Z" fill="#8e988f" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <g stroke="#a3aca2" strokeWidth="1.600" fill="none"><path d="M108 128 92 186M156 128 148 186M204 128 212 186M252 128 268 186M44 172 70 150H290L316 172M62 138H300" /></g>
      <path d="M180 141 214 156 180 172 146 156Z" fill="none" stroke="#d3333d" strokeWidth="4" strokeLinejoin="round" /><path d="M180 147 200 156 180 166 160 156Z" fill="#d3333d" />
      {CHUNKS.slice(0, broken).flatMap((g, i) => g.map((d) => <path key={d} d={d} fill="#1f2b28" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" className={i === broken - 1 ? "animate-pose" : undefined} />))}
      {broken ? <path d="M112 140 126 148 120 158 134 166M248 140 238 150 246 160 232 170" stroke={INK} strokeWidth="2.200" fill="none" strokeLinejoin="round" /> : null}
    </svg>
  );
}

export type Token = FighterView & { falling?: boolean; empty?: boolean };

export function Scene({ fighters, broken = 0, shake = false, places, labels = true, className, label }: {
  fighters: Token[]; /** Assauts terminés : autant de morceaux en moins. */ broken?: number; shake?: boolean; /** Places dessinées, vides comprises (attente). */ places?: number; labels?: boolean; className?: string; label: string;
}) {
  const n = Math.min(16, Math.max(places ?? 0, fighters.length)), at = spots(n);
  // l'élève toujours au premier rang, au centre
  const order = [...fighters].sort((a, b) => Number(b.me) - Number(a.me)).slice(0, n);
  return (
    <div role="img" aria-label={label} className={cn("tableau relative aspect-[360/200] w-full overflow-hidden", className)}>
      <div className={cn("absolute inset-0", shake && "animate-impact")}>
        <Stone broken={Math.min(3, broken)} />
        {at.map((s, i) => {
          const f = order[i];
          return (
            <span key={f?.id ?? `vide-${i}`} className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, zIndex: Math.round(s.y) }}>
              {f ? (
                <span className={cn("block", f.falling && "animate-chute")}>
                  {f.me ? <svg viewBox="0 0 20 10" className="mx-auto -mb-0.5 block w-1/3" aria-hidden><path d="M1 1h18l-9 8Z" fill="#f6d55c" stroke={INK} strokeWidth="1.500" /></svg> : null}
                  <Portrait look={f.look} aura={f.aura} />
                  {labels && n <= 8 && (n <= 5 || i < 4) ? <span className={cn("absolute top-full left-1/2 -translate-x-1/2 -translate-y-1 rounded-[2px] px-1.5 text-[0.700rem] leading-tight font-bold whitespace-nowrap", f.me ? "bg-craie-jaune text-encre" : "bg-ndop-950 text-craie-blanche")}>{f.short}</span> : null}
                </span>
              ) : <svg viewBox="0 0 100 100" aria-hidden className="block"><ellipse cx="50" cy="94" rx="34" ry="6" fill="none" stroke="#5c6b65" strokeWidth="3" strokeDasharray="7 7" /></svg>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
