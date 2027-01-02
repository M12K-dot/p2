import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Dalle de ciment gras : plaques larmées au centre, flaques, coulures de rouille. L'alpha garde la rugosité. Six mètres, se répète. */
const DALLE = /* glsl */ `void main(){vec2 p=vUv*6.;float a=fbm(vUv*6.,6.),b=fbm(vUv*24.+3.,24.),e=vn(vUv*300.,300.);vec3 c=mix(vec3(.3,.26,.25),vec3(.44,.39,.36),a)*(.86+.24*b);float r=.62+.2*b;
  vec2 q=fract(p/1.5),d=min(q,1.-q)*1.5;float j=smoothstep(.0,.014,min(d.x,d.y));c*=mix(.38,1.,j);float id=h21(floor(p/1.5));if(id>.45){vec2 l=p*9.;vec2 i=floor(l);vec2 f=fract(l)-.5;float s=mod(i.x+i.y,2.)<.5?f.x+f.y:f.x-f.y,u=mod(i.x+i.y,2.)<.5?f.x-f.y:f.x+f.y;float m=smoothstep(.13,.08,abs(s))*smoothstep(.46,.4,abs(u));c=mix(vec3(.3,.29,.31)*(.8+.3*a),vec3(.5,.48,.48),m*.55)*mix(.5,1.,j);r=.42-.1*m;}
  float ro=smoothstep(.55,.8,fbm(vUv*9.+7.,9.));c=mix(c,vec3(.36,.17,.08)*(.7+.5*b),ro*.45);float w=smoothstep(.53,.62,fbm(vUv*4.+11.,4.));r=mix(r,.05,w);c*=mix(1.,.55,w);gl_FragColor=vec4(c*(.94+.1*e),clamp(r,.03,1.));}`;
/** Briques noircies par la vapeur. Neuf mètres sur six. */
const BRIQUES = /* glsl */ `void main(){vec2 p=vec2(vUv.x*9.4,vUv.y*6.2);float a=fbm(vUv*vec2(12.,8.),64.),b=fbm(vUv*vec2(60.,40.)+3.,64.);vec2 q=p/vec2(.25,.085);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float id=h21(floor(q)+3.);
  float j=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.13,f.y)*smoothstep(1.,.87,f.y);vec3 c=mix(vec3(.5,.17,.1),vec3(.66,.3,.17),id)*(.7+.5*a);c=mix(c,vec3(.26,.13,.12),step(.86,id)*.7);c=mix(vec3(.34,.3,.27)*(.7+.4*b),c,j);
  float s=smoothstep(.2,.9,vUv.y*.7+a*.5);c=mix(c,vec3(.11,.08,.08),s*.72);gl_FragColor=vec4(c,mix(.92,.78,j));}`;
/** Bande zébrée devant la chaudière. */
const ZEBRE = /* glsl */ `float d=max(abs(vLoc.x)-2.5,abs(vLoc.z-.55)-.02),ba=1.-smoothstep(.16,.17,abs(max(abs(vLoc.x)*.0,abs(vLoc.z-1.5))-.0)),us=smoothstep(.2,.6,dt_g+q.r*.6);ba*=1.-smoothstep(3.1,3.12,abs(vLoc.x));float z=step(.5,fract((vLoc.x+vLoc.z)*2.2));base=mix(base,mix(vec3(.03,.025,.03),vec3(.78,.46,.02),z),ba*us*.9);rough=mix(rough,.6,ba*.7);`;
export const CHAUFFERIE: PlanLieu = { nom: "chaufferie", sol: DALLE, pasSol: 6, mur: BRIQUES, tailleMur: [9.4, 6.2], trace: ZEBRE, cone: 0.1, rais: [{ de: [-4.9, 4.6, 4.1], a: [0.6, 0.1, 2.4], r0: 0.55, r1: 1.3, c: [0.4, 0.62, 1.1], force: 0.1 }], poussiere: { boite: [[-4, 0.2, -1], [4, 5, 7]], c: 0xffd9b0 } };
export const REFLETS_CHAUFFERIE: Carte[] = [[0xffe0b4, 22, [-3, 6, 5], 2, 2], [0xff6a1e, 9, [0, 2.4, -3], 1.6, 1.6], [0x7fb0ff, 7, [-5, 3.8, 4], 1.4, 2.4], [0xff9a50, 8, [4.5, 2.4, 2.2], 0.7, 0.7], [0xff9a50, 8, [-4.5, 2.4, 1], 0.7, 0.7], [0x5a2418, 0.6, [0, 3, -4], 10, 6], [0x3a2e2a, 0.5, [0, -0.5, 2], 14, 14], [0x4a2a20, 0.4, [0, 3, 9], 10, 6]];
