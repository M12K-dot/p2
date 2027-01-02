import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Pavés mouillés, en rangs décalés. L'alpha garde la rugosité. Quatre mètres, se répète. */
const PAVES = /* glsl */ `void main(){vec2 p=vUv*vec2(10.,16.);p.x+=.5*mod(floor(p.y),2.);vec2 i=floor(p),f=fract(p);i.x=mod(i.x,10.);float id=h21(i),e=min(min(f.x,1.-f.x)*1.6,min(f.y,1.-f.y));float j=smoothstep(.02,.16,e);float g=fbm(vUv*40.,256.);vec3 c=mix(vec3(.13,.12,.16),vec3(.26,.23,.27),id)*(.7+.6*g);c=mix(vec3(.03,.03,.04),c,j);float eau=smoothstep(.45,.6,fbm(vUv*5.,64.));gl_FragColor=vec4(c*mix(1.,.6,eau),clamp(mix(.75,.16,eau)+(1.-j)*.15,.06,1.));}`;
/** Le ciel de nuit sur les toits de la ville : étoiles, lune, nuages, fenêtres au loin. */
const NUIT = /* glsl */ `void main(){vec2 p=vec2(vUv.x*52.,vUv.y*26.);float y=vUv.y;vec3 c=mix(vec3(.16,.13,.36),vec3(.025,.03,.11),smoothstep(.08,.75,y));vec2 m=p-vec2(37.5,19.);float d=length(m);c+=vec3(.5,.55,.8)*.16*exp(-d*.3);float l=smoothstep(1.55,1.48,d);c=mix(c,vec3(.95,.93,.8)*(.72+.35*fbm(m*.5+3.,64.)),l);vec2 s=floor(p*3.),f=fract(p*3.)-.5;float h=h21(s);c+=(1.-l)*step(.965,h)*smoothstep(.16*h,.0,length(f))*vec3(.9,.95,1.1)*smoothstep(.2,.5,y);float n=fbm(vUv*vec2(7.,13.),64.);c=mix(c,vec3(.24,.22,.46),smoothstep(.5,.72,n)*.45*(1.-l*.6));
  float b=floor(p.x/1.9),t=3.2+3.*h21(vec2(b,2.)),x=fract(p.x/1.9);float toit=t+.55*(.5-abs(x-.5))*step(.4,h21(vec2(b,6.)));if(p.y<toit){c=vec3(.045,.045,.11)*(.8+.5*h21(vec2(b,8.)));vec2 w=vec2(x*4.,p.y*1.7),wi=floor(w),wf=fract(w);if(wf.x>.28&&wf.x<.72&&wf.y>.25&&wf.y<.75&&h21(vec2(wi.x+b*7.,wi.y))>.72&&p.y<t-.3)c=vec3(.95,.58,.2)*.75;}gl_FragColor=vec4(c,1.);}`;
export const ANNEXE: PlanLieu = { nom: "annexe", sol: PAVES, pasSol: 4, mur: NUIT, tailleMur: [52, 26], cone: 0, ombre: [6, 26], poussiere: { boite: [[-4, 0.2, -2], [4, 8, 1]], c: 0xffd9a0 } };
export const REFLETS_ANNEXE: Carte[] = [[0xcfe0ff, 12, [-5, 9, 9], 3, 3], [0xffb45a, 5, [-2.7, 2, -2], 1.6, 1], [0xffb45a, 5, [2.7, 2, -2], 1.6, 1], [0xffc97a, 4, [0, 5, 3], 1.4, 1], [0x4a5cb0, 0.9, [0, 4, 9], 14, 8], [0x2a1a26, 0.5, [0, -1, 0], 14, 14]];
export const PAS = 2.7;
/** Le milieu du plancher d'une salle. */
export const salle = (i: number): [number, number, number] => [((i % 3) - 1) * PAS, Math.floor(i / 3) * PAS, -0.95];
