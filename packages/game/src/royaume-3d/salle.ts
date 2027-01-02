import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Dallage en damier : pierre ivoire et marbre rose, veines, joints d'or. Quatre cases de 90 cm, se répète. */
const DALLES = /* glsl */ `void main(){vec2 p=vUv*4.;vec2 i=floor(p),f=fract(p);float id=h21(i+3.),pair=mod(i.x+i.y,2.);
  float w=fbm(vUv*vec2(9.,9.)+fbm(vUv*7.+id,7.)*.9,9.),v=pow(1.-abs(fbm(vUv*6.+vec2(w*1.4,-w),6.)*2.-1.),9.),v2=pow(1.-abs(fbm(vUv*14.+vec2(-w,w*2.),14.)*2.-1.),12.);
  vec3 a=vec3(.77,.7,.64),b=vec3(.72,.585,.585);vec3 c=mix(a,b,pair);c*=.93+.09*w+.05*id;c=mix(c,mix(vec3(.66,.57,.52),vec3(.82,.71,.7),pair),v*.4+v2*.2);
  float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.006,.011,e);c=mix(vec3(.55,.4,.3),c,j);float bi=smoothstep(.011,.028,e);c*=.9+.1*bi;
  gl_FragColor=vec4(c,clamp(.2+.12*w+(1.-j)*.5,0.,1.));}`;
/** La grande rose, projetée par le soleil : verre clair au centre, pour lire le plateau, puis deux couronnes de pétales de couleur. */
export const ROSE = /* glsl */ `vec3 verre(float k){k=mod(k,4.);return k<.5?vec3(1.,.13,.34):k<1.5?vec3(1.,.6,.05):k<2.5?vec3(.03,.66,.62):vec3(.4,.16,1.);}
void main(){vec2 p=(vUv-.5)*2.;float r=length(p),a=atan(p.y,p.x)/6.2831853+.5;vec3 clair=vec3(1.);vec3 c=clair;float pl=0.;
  float s1=fract(a*12.),n1=floor(a*12.);vec2 q1=vec2((s1-.5)*6.2831853*r/12.,r-.5);float d1=length(q1*vec2(1.25,1.))-.092;
  float s2=fract(a*12.+.5),n2=floor(a*12.+.5);vec2 q2=vec2((s2-.5)*6.2831853*r/12.,r-.755);float d2=length(q2*vec2(.92,1.))-.135;
  vec3 fond=vec3(1.,.84,.66)*.5;c=mix(clair,fond,smoothstep(.375,.385,r));c=mix(c,verre(n1)*1.25,1.-smoothstep(-.004,.004,d1));c=mix(c,verre(n2+2.)*1.2,1.-smoothstep(-.004,.004,d2));
  pl=max(pl,1.-smoothstep(.006,.012,abs(r-.38)));pl=max(pl,1.-smoothstep(.005,.011,abs(d1)));pl=max(pl,1.-smoothstep(.005,.011,abs(d2)));pl=max(pl,(1.-smoothstep(.008,.014,abs(r-.935))));
  c*=1.-pl*.75;c*=1.-smoothstep(.94,.96,r);c*=.94+.1*vn(vUv*24.,24.);gl_FragColor=vec4(clamp(c*.8,0.,1.),1.);}`;
/** Deux gradins de trois marches, de part et d'autre du plateau : les mêmes cotes que l'atelier. */
export const GRADINS = [-1, 1].flatMap((s) => [0, 1, 2].flatMap((k) => Array.from({ length: 5 }, (_, i) => { const a = -s * 1.3, x = -1.5 + i * 0.75 + (k % 2) * 0.3, z = -0.16 - k * 0.66; return { x: s * 3.55 + x * Math.cos(a) + z * Math.sin(a), y: 0.34 + k * 0.34, z: 0.35 - x * Math.sin(a) + z * Math.cos(a), cap: a + Math.sin(i * 5 + k) * 0.12 }; })));
export const SALLE: PlanLieu = { nom: "salle-damier", sol: DALLES, pasSol: 3.6, cone: 0, ombre: [5, 20], rais: [{ de: [-3.15, 5.6, -5.1], a: [-3.6, 0.1, -2.6], r0: 0.75, r1: 0.95, c: [1, 0.66, 0.82], force: 0.08 }, { de: [3.15, 5.6, -5.1], a: [3.6, 0.1, -2.6], r0: 0.75, r1: 0.95, c: [0.72, 0.8, 1], force: 0.08 }], poussiere: { boite: [[-3.6, 0.3, -4.4], [3.6, 4.6, 3]], c: 0xfff0d0 } };
export const REFLETS: Carte[] = [[0xfff0d8, 15, [-4, 7.5, 6], 3.4, 3.4], [0xffb9d2, 2.6, [-6, 3, -1], 7, 4], [0xffc9da, 2.6, [6, 3, -1], 7, 4], [0xff7fae, 4, [-3.1, 3.5, -5.6], 1.8, 3.8], [0x55d6d0, 4, [3.1, 3.5, -5.6], 1.8, 3.8], [0xfff2e0, 0.9, [0, 7.5, 0], 14, 14], [0xe9cfc8, 0.6, [0, -0.6, 0], 20, 20], [0xfbe6d6, 1.35, [0, 3, 8], 12, 6]];
