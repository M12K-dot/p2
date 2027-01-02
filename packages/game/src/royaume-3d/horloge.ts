import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Parquet court, en damier de petites lames, blond et miel. Se répète tous les 2,4 m. */
const DAMIER = /* glsl */ `void main(){vec2 p=vUv*6.;vec2 i=floor(p),f=fract(p);float k=mod(i.x+i.y,2.);vec2 q=k<.5?f:f.yx;float l=floor(q.y*4.),y=fract(q.y*4.);float id=h21(mod(i,6.)+l*3.1+1.7),g=fbm(vec2(q.x*5.+id*7.+i.x,(q.y+i.y)*22.),64.);vec3 a=mix(vec3(.72,.51,.33),vec3(.88,.68,.46),id);a*=.86+.26*g;float j=min(min(y,1.-y)*.25,min(q.x,1.-q.x));a=mix(a*.55,a,smoothstep(.0,.016,j));gl_FragColor=vec4(a,.44+.16*g);}`;
/** Briques abricot, joints crème, quelques-unes plus roses. */
const BRIQUE = /* glsl */ `void main(){vec2 m=vec2(vUv.x*10.4,vUv.y*7.2);vec2 q=m/vec2(.5,.2);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 i=floor(q),f=fract(q);float id=h21(i+3.3),w=fbm(m*2.2,64.);vec2 d=min(f,1.-f)*vec2(.5,.2);float e=min(d.x,d.y)+.005*(vn(m*16.,256.)-.5),j=smoothstep(.006,.018,e);vec3 a=mix(vec3(.90,.62,.43),vec3(.97,.74,.55),id);a=mix(a,vec3(.92,.60,.55),step(.84,id));a*=.9+.18*w;gl_FragColor=vec4(mix(vec3(.96,.86,.72),a,j),.86);}`;
export const HORLOGE: PlanLieu = { nom: "horloge", sol: DAMIER, pasSol: 2.4, mur: BRIQUE, tailleMur: [10.4, 7.2], cone: 0, miroir: 0.3, ombre: [3, 15], poussiere: { boite: [[-3, 0.4, -2.4], [3, 5, 3]], c: 0xfff0d0 } };
export const REFLETS_HORLOGE: Carte[] = [[0xfff2d8, 12, [-4, 7, 6], 3, 3], [0xbfe6ff, 5, [0, 3.7, -3.2], 4, 4], [0xffcfa8, 1.9, [-6, 2.6, 1], 8, 5], [0xffcfa8, 1.9, [6, 2.6, 1], 8, 5], [0xfff6e6, 1.2, [0, 8, 1], 12, 12], [0xb98d64, 0.7, [0, -0.6, 1], 14, 14], [0xfff2e0, 1.5, [0, 3, 9], 12, 6]];
/** Les apprentis horlogers, sur deux bancs de chaque côté. */
export const HORLOGERS: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 1.05, x = -1.08 + i * 0.72, z = -0.06 - k * 0.66; return { x: s * 3.55 + x * Math.cos(a) + z * Math.sin(a), y: 0.03 + k * 0.34, z: 0.9 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
