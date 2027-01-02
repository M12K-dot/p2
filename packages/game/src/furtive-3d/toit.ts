import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Gravier goudronné du toit, avec des flaques qui renvoient la ville. */
const GRAVIER = /* glsl */ `void main(){vec2 p=vUv*6.;float g=vn(p*34.,204.),h=vn(p*71.,426.),n=fbm(vUv*4.,4.);vec3 c=mix(vec3(.13,.15,.2),vec3(.28,.29,.33),g*.6+h*.4)*(.6+.6*n);float f=smoothstep(.56,.64,fbm(vUv*3.+.3,3.));c=mix(c,vec3(.05,.07,.11),f);gl_FragColor=vec4(c,mix(.9,.07,f));}`;
/** La ville endormie : des toits en rangs, des fenêtres allumées, une grande lune basse. */
const VILLE = /* glsl */ `void main(){vec2 u=vUv;vec3 c=mix(vec3(.12,.22,.34),vec3(.02,.045,.13),smoothstep(.15,.8,u.y));vec2 m=(u-vec2(.62,.66))*vec2(2.25,1.);float d=length(m);c+=vec3(.35,.5,.62)*exp(-d*7.)*.8;vec3 lu=vec3(.96,.93,.8)*(.82+.25*fbm(u*vec2(40.,18.),64.));c=mix(c,lu,smoothstep(.088,.083,d));
  float s=step(.9965,h21(floor(u*vec2(520.,230.))))*smoothstep(.35,.7,u.y)*step(u.y,.97)*smoothstep(.08,.14,d);c+=s*.8;float nu=fbm(vec2(u.x*5.,u.y*20.),64.);c=mix(c,c*1.5+vec3(.03,.05,.07),smoothstep(.55,.75,nu)*smoothstep(.9,.3,u.y)*.6);
  for(int k=0;k<3;k++){float f=float(k),n=26.-f*7.,x=u.x*n+f*3.7,i=floor(x),h=.2+.2*h21(vec2(i,f+2.))-.055*f,w=fract(x);float t=h+(h21(vec2(i,f+9.))>.5?.03*(1.-abs(w-.5)*2.):0.)+step(abs(w-.3),.035)*.035;if(u.y<t){vec3 b=mix(vec3(.05,.09,.16),vec3(.015,.025,.055),f*.5);vec2 q=vec2(w*(5.+f),u.y*(64.-f*14.)),e=floor(q),r=fract(q);float on=step(.68,h21(e+vec2(i*13.,f*31.)))*step(.22,r.x)*step(r.x,.78)*step(.25,r.y)*step(r.y,.8)*step(u.y,h-.012);b+=mix(vec3(1.,.66,.28),vec3(.5,.75,1.),step(.86,h21(e+i)))*on*(.5+.5*h21(e.yx+f));c=b;}}gl_FragColor=vec4(c,1.);}`;
export const TOIT: PlanLieu = { nom: "toit", sol: GRAVIER, pasSol: 6, mur: VILLE, tailleMur: [46, 20], cone: 0, poussiere: { boite: [[-4, 0.2, -4], [4, 5, 5]], c: 0x9fc4e0 }, ombre: [4, 24] };
export const REFLETS_TOIT: Carte[] = [[0xa8ccf0, 14, [5, 8, 4], 3, 3], [0xffa850, 8, [0, 1.2, 1], 5, 1.4], [0xd8ecff, 5, [3, 6, -12], 3, 3], [0x1a3048, 1, [0, 12, 0], 30, 30], [0xff8a34, 2, [-6, 1, 2], 2, 3]];
/** Les trois tentures des ateliers : ailes, moteur, gouvernail. */
export const TENTURES = [-1.62, 0, 1.62] as const;
export const TENTE = { z: 0.55, l: 1.38, h: 1.78 } as const;
/** Le planeur sur ses tréteaux, nez vers nous. */
export const PLANEUR = [0, 2.75, -2.6] as const;
/** Où va chaque pièce, dans le repère du planeur. */
export const PIECES: readonly (readonly [number, number, number])[][] = [
  [[-0.78, 0.16, 0.2], [0.78, 0.16, 0.2], [-1.66, 0.22, 0.2], [1.66, 0.22, 0.2], [-2.52, 0.3, 0.2], [2.52, 0.3, 0.2]],
  [[0, 0, 1.22], [-0.34, 0.06, 1.02], [0.34, 0.06, 1.02], [0, 0.34, 0.96], [0, -0.3, 1], [0, 0, 1.56]],
  [[-0.5, 0.12, -2.1], [0.5, 0.12, -2.1], [0, 0.5, -2.1], [0, 0.48, -2.5], [0, 0.24, -0.5], [0, 0.02, -1.3]],
];
/** Le brasero de l'assemblée, et la caisse d'où l'on tire ses outils. */
export const BRASERO = [0, 0, 2.05] as const;
export const OUTILS_T = [[-0.72, 0.62, 3.62], [0, 0.62, 3.62], [0.72, 0.62, 3.62]] as const;
