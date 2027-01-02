import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Dalles de marbre crème et lilas, en losanges, filet d'or. Deux sur deux, se répète. */
const DALLES = /* glsl */ `void main(){vec2 p=vUv*2.;vec2 q=vec2(p.x+p.y,p.x-p.y);vec2 i=floor(q),f=fract(q)-.5;float k=mod(i.x+i.y,2.),w=fbm(vUv*5.+k*3.7,5.),v=abs(fbm(vUv*9.,9.)-.5);vec3 a=mix(vec3(.90,.84,.78),vec3(.73,.64,.85),k);a*=.9+.16*w;a=mix(a,a*.84,1.-smoothstep(.0,.035,v));
  float e=.5-max(abs(f.x),abs(f.y));a=mix(vec3(.80,.62,.32),a,smoothstep(.012,.02,e));gl_FragColor=vec4(a,.24+.1*w);}`;
/** Toile lilas à médaillons : un cachet et une plume, en camaïeu. */
const TOILE = /* glsl */ `float s1(float d){return 1.-smoothstep(-.003,.005,d);}
void main(){vec2 m=vec2((vUv.x-.5)*11.2,vUv.y*5.);vec2 k=vec2(.62,.78),u=m/k;vec2 a=(fract(u)-.5)*k,b=(fract(u+.5)-.5)*k;float l=.13+.008*sin(atan(a.y,a.x)*9.);float d=min(abs(length(a)-l)-.007,length(a)-.045);vec2 c=mat2(.8,-.6,.6,.8)*b;float n=max(abs(c.x)-.05*sqrt(max(0.,1.-pow(c.y/.15,2.))),-(abs(c.x)-.004));d=min(d,min(n,max(abs(c.x)-.005,abs(c.y+.05)-.16)));
  vec3 x=mix(vec3(.70,.60,.88),vec3(.66,.55,.85),smoothstep(-.1,.1,sin(m.x/k.x*6.2832)));x=mix(x,vec3(.83,.75,.96),s1(d)*.75);x*=.95+.08*fbm(m*2.4,64.);gl_FragColor=vec4(x,.8);}`;
export const CHANCELLERIE: PlanLieu = { nom: "chancellerie", sol: DALLES, pasSol: 1.7, mur: TOILE, tailleMur: [11.2, 5], cone: 0, ombre: [3, 14], poussiere: { boite: [[-3, 0.4, -2], [3, 4.2, 3]], c: 0xfff0d8 } };
export const REFLETS_CHANCELLERIE: Carte[] = [[0xfff0d8, 12, [-4, 6, 6], 3, 3], [0xbfe6ff, 5, [-3.6, 2.3, -3], 1.3, 3], [0xbfe6ff, 5, [3.6, 2.3, -3], 1.3, 3], [0xd9c6ff, 1.8, [-6, 2.6, 1], 8, 5], [0xffd9ee, 1.8, [6, 2.6, 1], 8, 5], [0xfff4ec, 1.3, [0, 6, 1], 12, 12], [0xcbb8dd, 0.7, [0, -0.6, 1], 14, 14], [0xfff0e4, 1.5, [0, 3, 9], 12, 6]];
/** Les greffiers, sur deux bancs de chaque côté. */
export const GREFFIERS: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 0.85, x = -1.08 + i * 0.72, z = -0.06 - k * 0.66; return { x: s * 3.35 + x * Math.cos(a) + z * Math.sin(a), y: 0.03 + k * 0.34, z: 0.15 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
