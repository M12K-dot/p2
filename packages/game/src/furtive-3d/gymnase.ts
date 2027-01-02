import type { Carte, PlanLieu } from "../trois-d/lieu";

/** Parquet de gymnase : lames, joints, fil du bois ; l'alpha garde la rugosité. Huit mètres de côté, se répète. */
export const PARQUET = /* glsl */ `void main(){vec2 p=vUv*8.;float l=floor(p.x/.11),x=fract(p.x/.11);float d=h21(vec2(mod(l,73.),3.))*1.9;float y=(p.y+d)/2.,n=floor(y);float id=h21(vec2(mod(l,73.),mod(n,4.)+.5));y=fract(y);
  float g=fbm(vec2(p.x*9.+id*17.,p.y*.55+id*9.),512.);float an=.5+.5*sin((p.x*26.+fbm(vec2(p.x*3.+id*5.,p.y*.7),512.)*9.)*2.);
  vec3 c=mix(vec3(.47,.27,.13),vec3(.66,.43,.23),id);c=mix(c*.62,c*1.14,g);c*=.9+.14*an;c=mix(c,c*vec3(1.05,.86,.74),step(.82,id)*.6);
  float j=smoothstep(0.,.05,x)*smoothstep(1.,.95,x)*smoothstep(0.,.003,y)*smoothstep(1.,.997,y);c*=mix(.34,1.,j);
  float s=fbm(vUv*5.,5.);float us=smoothstep(.5,.75,s);gl_FragColor=vec4(c*(.94+.1*s),clamp(.25+us*.2+(1.-j)*.4+(g-.5)*.1,0.,1.));}`;
/** Mur du fond : enduit ocre, soubassement jade, et la grande cible peinte à même le mur. Seize mètres sur huit. */
export const MUR = /* glsl */ `void main(){vec2 p=vec2(vUv.x*16.-8.,vUv.y*8.);float a=fbm(vUv*vec2(14.,7.),64.),b=fbm(vUv*vec2(60.,30.)+3.,64.),e=vn(vUv*vec2(420.,210.),512.);
  vec2 q=p/vec2(.42,.2);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float j=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y);float id=h21(floor(q)+7.);
  vec3 c=vec3(.86,.58,.16)*(.86+.22*a)*(.95+.09*id);float r=.72;
  float d=length(p-vec2(0.,3.35))+ (b-.5)*.018;float k=d/.64;vec3 rg=mod(floor(k),2.)<.5?vec3(.74,.1,.05):vec3(.93,.87,.74);if(k<1.)rg=vec3(.78,.1,.05);float in_=smoothstep(3.2,3.19,d);rg*=.84+.26*a;rg*=.96+.07*id;r=mix(r,.55,in_);c=mix(c,rg,in_);
  float lz=smoothstep(.012,.0,abs(fract(k)-.0)*.64)+smoothstep(.012,.0,abs(fract(k)-1.)*.64);c=mix(c,c*.6,lz*in_*.5);
  float ec=smoothstep(.6,.72,b*.55+a*.5+(1.-j)*.05);c=mix(c,vec3(.66,.56,.43)*(.8+.3*b),ec*.85);r=mix(r,.92,ec);
  if(p.y<1.9){c=vec3(.05,.33,.27)*(.82+.3*a)*(.97+.05*id);r=.45;float t=smoothstep(.62,.78,b*.5+a*.3+.35*smoothstep(.5,0.,p.y));c=mix(c,vec3(.42,.36,.28),t*.7);}
  float cou=smoothstep(.55,.9,vn(vec2(p.x*3.1,p.y*.22),512.))*smoothstep(8.,2.,p.y);c*=1.-.28*cou*a;
  c*=mix(.72,1.,j);c*=.95+.1*e;c*=mix(.72,1.,smoothstep(0.,.5,p.y));gl_FragColor=vec4(c,r);}`;

/** Tracés du terrain, usés. */
const TRACES = /* glsl */ `float d=length(vLoc.xz),fw=fwidth(d)+.004,us=smoothstep(.25,.6,dt_g+q.r*.5);float l1=1.-smoothstep(.035,.035+fw,abs(d-2.7)),l2=1.-smoothstep(.03,.03+fw,abs(vLoc.z-4.1)),l3=1.-smoothstep(.03,.03+fw,abs(abs(vLoc.x)-6.4));
base=mix(base,vec3(.78,.7,.55),max(l1,l3)*us*.85);base=mix(base,vec3(.55,.03,.015),l2*us*.85);`;
/** Le gymnase de l'annexe, la nuit : poursuite chaude, trois rais de lune. */
export const GYMNASE: PlanLieu = { nom: "gymnase", sol: PARQUET, mur: MUR, trace: TRACES, cone: 0.16, rais: [-3.2, 0.2, 3.6].map((z) => ({ de: [-8.4, 6, z], a: [-2.4, 0.4, z - 1], r0: 0.9, r1: 1.25, c: [0.35, 0.52, 1], force: 0.1 })), poussiere: { boite: [[-5, 0.2, -4], [5, 6, 6]], c: 0xffedce } };
export const REFLETS: Carte[] = [[0xffdca8, 26, [3, 7, 5], 2.2, 2.2], ...[-3.2, 0.2, 3.6].map((z): Carte => [0x86a9ff, 5, [-7.5, 5, z], 1.5, 4]), [0xff9a50, 7, [4.6, 5.6, -2.6], 1.2, 0.8], [0xff9a50, 7, [4.6, 5.6, 2.6], 1.2, 0.8], [0xd89a40, 0.55, [0, 3.5, -5], 15, 6], [0x7a4a28, 0.5, [0, -0.4, 0], 20, 20], [0xff5a28, 2.2, [6.8, 1.6, -3], 1.5, 2.5], [0xbba27a, 0.35, [0, 3, 9], 14, 5]];
