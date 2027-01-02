import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Parquet de miel, en point de Hongrie. Se répète tous les 2 m. */
const PARQUET = /* glsl */ `void main(){vec2 p=vUv*vec2(8.,12.);float c=floor(p.x),s=mod(c,2.)<.5?1.:-1.,x=fract(p.x);float y=p.y+s*(x-.5)*.9;float i=floor(y),f=fract(y);float id=h21(vec2(mod(c,8.),mod(i,12.))+2.7),g=fbm(vec2(vUv.x*8.+id*5.,vUv.y*40.),8.);float j=min(min(f,1.-f)*.9,min(x,1.-x)*1.1);vec3 a=mix(vec3(.80,.55,.29),vec3(.93,.70,.42),id);a*=.88+.24*g;a=mix(a*.55,a,smoothstep(.0,.045,j));gl_FragColor=vec4(a,.5+.12*g);}`;
/** Papier menthe à rayures, semé de balles et de petits cerfs-volants. */
const PAPIER = /* glsl */ `float s1(float d){return 1.-smoothstep(-.003,.005,d);}
void main(){vec2 m=vec2((vUv.x-.5)*10.8,vUv.y*4.7);vec3 x=mix(vec3(.60,.84,.75),vec3(.68,.89,.81),step(.5,fract(m.x/.54)));vec2 k=vec2(.54,.8),u=m/k;vec2 q=floor(u),a=(fract(u)-.5)*k;float o=mod(q.x+q.y,2.);vec3 c=vec3(.97,.94,.83);
  if(o<.5){float l=length(a);x=mix(x,c,s1(l-.075));x=mix(x,vec3(.95,.60,.52),s1(l-.075)*s1(abs(a.x+a.y*.5)-.02));}else{float d=abs(a.x)*1.5+abs(a.y)-.12;x=mix(x,c,s1(d));x=mix(x,vec3(.98,.78,.36),s1(d)*step(a.x,0.));x=mix(x,c,s1(max(abs(a.x+.02*sin(a.y*40.))-.006,abs(a.y+.18)-.06)));}
  x*=.96+.07*fbm(m*2.4,64.);gl_FragColor=vec4(x,.82);}`;
export const ATELIER: PlanLieu = { nom: "atelier", sol: PARQUET, pasSol: 2, mur: PAPIER, tailleMur: [10.8, 4.7], cone: 0, miroir: 0.3, ombre: [3, 14], poussiere: { boite: [[-3, 0.5, -2], [3, 4, 3]], c: 0xfff0c8 } };
export const REFLETS_ATELIER: Carte[] = [[0xfff0d0, 12, [-4, 6, 6], 3, 3], [0xbfe9ff, 5, [-3, 2, -3.2], 1.6, 1.6], [0xb9ecd6, 1.8, [-6, 2.6, 1], 8, 5], [0xffe0b8, 1.8, [6, 2.6, 1], 8, 5], [0xfff6e6, 1.3, [0, 6, 1], 12, 12], [0xd2a46a, 0.7, [0, -0.6, 1], 14, 14], [0xfff2e0, 1.5, [0, 3, 9], 12, 6]];
/** Les apprentis, assis sur de gros cubes, de chaque côté. */
export const APPRENTIS: Siege[] = [-1, 1].flatMap((s) => [0, 1].flatMap((k) => Array.from({ length: 4 }, (_, i): Siege => { const a = -s * 0.85, x = -1.08 + i * 0.72, z = -k * 0.7; return { x: s * 3.3 + x * Math.cos(a) + z * Math.sin(a), y: 0.35 + k * 0.36, z: 0.1 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.85 + Math.sin(i * 5 + k) * 0.14 }; })));
