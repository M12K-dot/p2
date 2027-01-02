import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Plancher de classe : lames larges, usées au milieu, clous. L'alpha garde la rugosité. Quatre mètres, se répète. */
const PLANCHER = /* glsl */ `void main(){vec2 p=vUv*4.;float l=floor(p.x/.2),f=fract(p.x/.2),d=h21(vec2(mod(l,20.),3.))*2.,y=p.y+d,b=floor(y/2.),fy=fract(y/2.);float id=h21(vec2(mod(l,20.),mod(b,2.)+5.));
  float g=fbm(vec2(p.x*26.+id*9.,p.y*2.5+id*5.),512.);vec3 c=mix(vec3(.42,.25,.14),vec3(.62,.4,.23),id)*(.62+.6*g);float j=smoothstep(0.,.045,f)*smoothstep(1.,.955,f)*smoothstep(0.,.005,fy)*smoothstep(1.,.995,fy);c*=mix(.3,1.,j);
  float n=1.-smoothstep(.012,.016,length(vec2((f-.2)*.2,(fy-.02)*2.)));n=max(n,1.-smoothstep(.012,.016,length(vec2((f-.8)*.2,(fy-.02)*2.))));c=mix(c,vec3(.12),n);float w=fbm(vUv*3.,3.);gl_FragColor=vec4(c,clamp(.3+(1.-j)*.4+w*.3-.1,.08,1.));}`;
/** Poussière de craie au pied du tableau, et l'allée que les pas ont claircie. */
const CRAIE = /* glsl */ `float us=smoothstep(.2,.75,dt_g+q.r*.3);base=mix(base,vec3(.78,.74,.66),us*.34*smoothstep(1.6,.0,abs(vLoc.z+1.7))*smoothstep(2.6,.6,abs(vLoc.x)));base*=1.+.16*smoothstep(1.1,.2,abs(vLoc.x))*us;`;
export const ETUDE: PlanLieu = { nom: "etude", sol: PLANCHER, pasSol: 4, trace: CRAIE, cone: 0.05, rais: [{ de: [2.55, 2.2, -0.9], a: [-0.3, 0, 0.9], r0: 0.42, r1: 0.8, c: [0.45, 0.62, 1.2], force: 0.24 }, { de: [-2.55, 1.2, -0.9], a: [-0.7, 0.3, 0.2], r0: 0.4, r1: 0.85, c: [1.2, 0.6, 0.25], force: 0.16 }], poussiere: { boite: [[-2.6, 0.2, -3.2], [2.6, 3.6, 3.4]], c: 0xffe2b0 } };
export const REFLETS_ETUDE: Carte[] = [[0xffe0b0, 16, [-2, 4, 6], 2.2, 2.2], [0xffc070, 8, [-2, 3, -1], 0.8, 0.5], [0xffc070, 8, [2, 3, -1], 0.8, 0.5], [0xff8a34, 5, [-3, 1.2, -1], 1, 2.2], [0x7fa4ff, 7, [3, 1.8, -1], 1.2, 1.6], [0x35474c, 0.8, [0, 2, 7], 10, 6], [0x5a3a22, 0.6, [0, -0.5, 0], 14, 14]];
/** Porte, fenêtre, trappe, conduit : les mêmes places que dans l'atelier. */
export const ENTREES = [[-2.611, 0, -0.9], [2.611, 1, -0.9], [-0.85, 0, 1.15], [1.25, 2.75, 0.3]] as const;
/** Inclinaison des murs de côté. */
export const CAP_MUR = Math.PI / 2 - Math.atan2(1.4, 8.2);
