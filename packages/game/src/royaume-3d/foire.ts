import type { Carte, PlanLieu } from "../trois-d/lieu";
import { rangee, type Siege } from "./foule";

/** Terre battue blonde, sciure et brins de paille, quelques papiers de couleur déjà tombés. */
const SCIURE = /* glsl */ `void main(){vec2 p=vUv*8.;float w=fbm(vUv*6.,6.),g=vn(vUv*120.,120.);vec3 a=mix(vec3(.84,.69,.46),vec3(.93,.80,.58),w);a*=.93+.1*g;
  vec2 q=p*6.,i=mod(floor(q),48.),f=fract(q)-.5;float id=h21(i+1.3),an=id*6.28;vec2 r=mat2(cos(an),-sin(an),sin(an),cos(an))*f;float t=step(abs(r.x),.34)*step(abs(r.y),.02);a=mix(a,vec3(.97,.86,.55),t*step(.45,id)*.8);
  vec2 u=p*2.3,k=mod(floor(u),18.4),h=fract(u)-.5;float n=h21(floor(mod(u,18.))+9.7);vec2 c=h-.5*(vec2(h21(k+3.),h21(k+5.))-.5);float e=step(max(abs(c.x+c.y*.4),abs(c.y-c.x*.3)),.045)*step(.72,n);vec3 x=n>.93?vec3(.94,.27,.5):n>.86?vec3(0.,.63,.62):n>.79?vec3(1.,.97,.9):vec3(.42,.24,.75);a=mix(a,x,e);gl_FragColor=vec4(a,.95);}`;
export const FOIRE: PlanLieu = { nom: "foire", sol: SCIURE, pasSol: 4.2, cone: 0, miroir: 0.25, ombre: [4, 24] };
export const REFLETS_FOIRE: Carte[] = [[0xfff0d8, 12, [5, 8, 7], 3.6, 3.6], [0x9fe6ea, 2.3, [-7, 4, 0], 8, 6], [0xffd9c2, 2, [7, 4, 0], 8, 6], [0x8fdcea, 1.5, [0, 8.5, 0], 16, 16], [0xff9fb8, 1.3, [-3, 2.5, -6], 5, 4], [0xe2c089, 0.8, [0, -0.6, 3], 20, 16], [0xf2f6ee, 1.5, [0, 3, 9], 14, 7]];
/** Derrière les cordes, en deux arcs, et quelques flâneurs devant les baraques. */
export const BADAUDS: Siege[] = [-1, 1].flatMap((s) => [...Array.from({ length: 9 }, (_, i): Siege => { const a = 0.62 + (i % 5) * 0.215 + (i > 4 ? 0.1 : 0), r = i > 4 ? 5.5 : 4.85; return { x: s * Math.sin(a) * r, y: -0.02, z: 2.2 - Math.cos(a) * (r + 0.3), cap: -s * a * 0.9, e: 1.05 }; }), ...rangee([s * 3.7, -0.02, -1.35], [s * 4.9, -0.02, -0.7], 2, -s * 0.9)]);
