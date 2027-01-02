import type { Carte, PlanLieu } from "../trois-d/lieu";
import { rangee, type Siege } from "./foule";

/** Pelouse tondue en larges carreaux : brins courts, pâquerettes rares, quelques feuilles. */
const PELOUSE = /* glsl */ `void main(){vec2 p=vUv*2.;vec2 i=floor(p),f=fract(p);float pair=mod(i.x+i.y,2.),n=fbm(vUv*8.,8.),b=fbm(vUv*vec2(96.,40.)+n*2.,8.),d=fbm(vUv*vec2(40.,96.),8.);
  vec3 c=mix(vec3(.36,.58,.24),vec3(.46,.68,.3),smoothstep(-.02,.02,sin(p.x*3.14159)*sin(p.y*3.14159)));c*=.78+.34*mix(b,d,pair)+.16*n;
  vec2 q=vUv*26.,k=floor(q),g=fract(q)-.5;float h=h21(k+7.);vec2 o=vec2(h21(k+1.),h21(k+2.))*.5-.25;float r=length(g-o);if(h>.93){c=mix(c,vec3(.98,.95,.86),smoothstep(.13,.1,r));c=mix(c,vec3(.95,.7,.15),smoothstep(.05,.035,r));}else if(h<.03){c=mix(c,vec3(.86,.55,.2),smoothstep(.16,.13,length((g-o)*vec2(1.,1.9))));}
  gl_FragColor=vec4(c,.95);}`;
/** Le feuillage devant le soleil : des taches rondes et claires, bordées d'une ombre verte et douce. */
export const FEUILLAGE = /* glsl */ `float trou(vec2 u,float n,float s){vec2 p=u*n,i=floor(p);float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(float(x),float(y));float h=h21(c+s);vec2 o=vec2(h21(c+s+3.),h21(c+s+5.));m=max(m,smoothstep(.62,.4,length(p-c-o)/(.55+.55*h)));}return m;}
void main(){float a=trou(vUv,7.,1.),b=trou(vUv,12.,9.),k=clamp(max(a,b*.75),0.,1.);vec3 c=mix(vec3(.17,.25,.15),vec3(1.,.97,.88),k);float r=length(vUv-.5)*2.;c*=1.-smoothstep(.9,1.,r);gl_FragColor=vec4(c,1.);}`;
export const JARDIN: PlanLieu = { nom: "jardin-buis", sol: PELOUSE, pasSol: 4.4, cone: 0, ombre: [5, 20], rais: [{ de: [-1.9, 5.4, 0.6], a: [-0.9, 0.2, -1.6], r0: 0.35, r1: 0.6, c: [1, 0.86, 0.55], force: 0.07 }, { de: [-3.4, 5.6, -0.6], a: [-2.3, 0.1, -2.9], r0: 0.3, r1: 0.55, c: [1, 0.86, 0.55], force: 0.07 }], poussiere: { boite: [[-3.4, 0.4, -4], [3.4, 3.6, 2]], c: 0xffe9b0 } };
export const REFLETS_JARDIN: Carte[] = [[0xfff0cf, 15, [-5, 7.5, 6], 3.2, 3.2], [0xffd9a8, 2.2, [-7, 2.5, -1], 8, 4], [0xd8e6ff, 1.9, [7, 4, -1], 8, 5], [0xffe6c4, 2.4, [0, 4, -8], 12, 4], [0xbfdcff, 1.1, [0, 9, 0], 16, 16], [0x7fae5a, 0.55, [0, -0.6, 0], 20, 20], [0xfbe6d6, 1.1, [0, 3, 8], 12, 6]];
/** Assis sur l'herbe, sur les coussins des deux talus, au pied de l'arbre et derrière l'autre joueur. */
const talus: Siege[] = [-1, 1].flatMap((s) => [...Array.from({ length: 5 }, (_, i) => [(i - 2) * 0.8, 0.05, 0.02]), ...Array.from({ length: 4 }, (_, i) => [(i - 1.5) * 0.8, 0.31, -1.0])].map(([x, y, z], i) => { const a = -s * 1.02; return { x: s * 3.75 + x! * Math.cos(a) + z! * Math.sin(a), y: y! - 0.36, z: -0.1 - x! * Math.sin(a) + z! * Math.cos(a), cap: a + Math.sin(i * 5) * 0.14 }; }));
/** Les joueurs des tables du fond, debout de part et d'autre. */
export const LOIN: [number, number, number][] = [[-2.5, -5.0, 0.25], [2.6, -5.3, -0.3], [0.1, -7.2, 0.05]];
const joueurs: Siege[] = LOIN.flatMap(([x, z, r]) => [[-0.35, -0.72, 0.2], [1.02, 0.05, -1.25], [-1.02, 0.1, 1.2]].map(([u, v, c]) => ({ x: x + u! * Math.cos(r) + v! * Math.sin(r), y: 0, z: z - u! * Math.sin(r) + v! * Math.cos(r), cap: r + c! })));
export const PELOUSES: Siege[] = [...rangee([-1.75, -0.36, -2.75], [-0.85, -0.36, -3.05], 2, 0.2), ...rangee([0.9, -0.36, -3.1], [1.55, -0.36, -2.85], 2, -0.2), ...joueurs, ...talus];
