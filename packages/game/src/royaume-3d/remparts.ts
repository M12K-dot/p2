import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Pavés blonds de la berge, joints d'herbe, et de l'herbe où l'on ne marche pas. */
const PAVES = /* glsl */ `void main(){vec2 p=vUv*8.;p.x+=mod(floor(p.y),2.)*.5;vec2 i=mod(floor(p),8.),f=fract(p);float id=h21(i+2.7);float w=fbm(vUv*11.,11.);
  float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))+.03*(vn(vUv*40.,40.)-.5);float j=smoothstep(.02,.055,e);vec3 a=mix(vec3(.80,.72,.57),vec3(.87,.78,.66),id);a=mix(a,vec3(.83,.66,.58),step(.8,id)*.7);a*=.86+.2*w;
  vec3 h=mix(vec3(.34,.5,.32),vec3(.5,.62,.38),vn(vUv*60.,60.));gl_FragColor=vec4(mix(h,a,j),clamp(.82+.1*w,0.,1.));}`;
/** Le mur de la porte : gros appareil blond, quelques pierres roses, du lierre qui monte des douves et retombe des créneaux. */
const MUR = /* glsl */ `void main(){vec2 p=vec2(vUv.x*13.2,vUv.y*4.2);vec2 q=p/vec2(.62,.3);float r=floor(q.y);q.x+=.5*mod(r,2.)+.24*sin(r*2.3);vec2 i=floor(q),f=fract(q);float id=h21(i+5.1),w=fbm(vUv*vec2(33.,11.),64.);
  vec2 d=min(f,1.-f)*vec2(.62,.3);float e=min(d.x,d.y)+.008*(vn(p*14.,256.)-.5);float j=smoothstep(.006,.022,e);vec3 a=mix(vec3(.90,.81,.66),vec3(.97,.90,.77),id);a=mix(a,vec3(.95,.74,.70),step(.86,id));a=mix(a,vec3(.83,.74,.66),step(.72,id)*step(id,.79));a*=.9+.16*w;a*=mix(.92,1.05,smoothstep(.0,.3,f.y));vec3 c=mix(vec3(.72,.60,.49),a,j);
  float x=p.x-6.6,l=fbm(p*1.1+3.,64.),g=vn(p*13.,256.)*.6+vn(p*27.,512.)*.4;float b=smoothstep(.0,.16,l*1.5-.42-p.y*.55+.28*smoothstep(1.9,2.6,abs(x))),h=smoothstep(.0,.16,l*1.45-.62-(4.1-p.y)*.62);h*=smoothstep(2.,2.3,abs(x));float v=max(b,h)*step(.36,g+.2*max(b,h));c=mix(c,mix(vec3(.16,.42,.24),vec3(.42,.68,.32),g),v);gl_FragColor=vec4(c,.86);}`;
export const REMPARTS: PlanLieu = { nom: "remparts", sol: PAVES, pasSol: 3.4, mur: MUR, tailleMur: [13.2, 4.2], cone: 0, ombre: [6, 24] };
export const REFLETS_DEHORS: Carte[] = [[0xfff2dc, 13, [-4.5, 8, 7], 3.6, 3.6], [0x8fd0ff, 2.4, [-7, 4, 0], 8, 6], [0xbfe2ff, 2.2, [7, 4, 0], 8, 6], [0x7cc4ff, 1.5, [0, 8.5, 0], 16, 16], [0xffe2b0, 3, [0, 1.6, -3], 2, 3], [0xd9c79e, 0.7, [0, -0.6, 3], 20, 16], [0xeaf4ff, 1.5, [0, 3, 9], 14, 7]];
/** Le public des berges : mêmes cotes que les gradins de l'atelier. */
export const BERGES = [-1, 1].flatMap((s) => [0, 1, 2].flatMap((k) => Array.from({ length: 5 }, (_, i) => { const a = -s * 0.95, x = -1.5 + i * 0.75 + (k % 2) * 0.3, z = -0.16 - k * 0.66; return { x: s * 3.3 + x * Math.cos(a) + z * Math.sin(a), y: 0.34 + k * 0.34, z: 2.5 - x * Math.sin(a) + z * Math.cos(a), cap: a * 0.8 + Math.sin(i * 5 + k) * 0.12 }; })));
