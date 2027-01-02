import type { Carte, PlanLieu } from "../trois-d/lieu";
import type { Siege } from "./foule";

/** Cotes du couloir : les mêmes que l'atelier. */
export const PORTE = { x: 1.2, l: 1.3, h: 2.5, mur: -3, arc: 0.82 } as const;
const L = 8.4, P = 12, H = 5.2;
/** Marqueterie : carreaux de quatre triangles de bois, filet clair, clous d'ivoire. Trois carreaux sur trois, se répète. */
const PARQUET = /* glsl */ `float fil(vec2 p,float s){return fbm(vec2(p.x*3.,p.y*34.)+s*7.3,64.);}
void main(){vec2 p=vUv*3.;vec2 i=floor(p),f=fract(p)-.5;float id=h21(i+5.),v=step(abs(f.x),abs(f.y)),cote=v>.5?(f.y>0.?1.:2.):(f.x>0.?3.:4.);vec2 g=v>.5?f.yx:f;
  float b=fil(vec2(g.y,g.x)+id,cote),n=h21(i*3.1+cote);vec3 miel=vec3(.80,.60,.37),noyer=vec3(.70,.475,.285);vec3 c=mix(miel,noyer,mod(i.x+i.y+v,2.)*.85);c*=.86+.24*b+.05*n;
  float d=abs(abs(f.x)-abs(f.y));c=mix(vec3(.88,.74,.52),c,smoothstep(.008,.013,d));float e=.5-max(abs(f.x),abs(f.y));c=mix(vec3(.52,.32,.2),c,smoothstep(.02,.026,e));c=mix(vec3(.9,.77,.55),c,smoothstep(.034,.04,abs(e-.036)+.018));
  float q=abs(f.x)+abs(f.y);c=mix(vec3(.93,.84,.68),c,smoothstep(.075,.083,q));c=mix(vec3(.62,.36,.24),c,smoothstep(.045,.052,q));gl_FragColor=vec4(c,.3+.14*b);}`;
/** Papier peint armorié : rayures douces, treillis de losanges, une couronne et un pion qui alternent. `m` est en mètres. */
const PAPIER = /* glsl */ `float seuil(float d){return 1.-smoothstep(-.003,.004,d);}
float couronne(vec2 p){float h=.012+.062*abs(cos(p.x*34.9));float d=max(abs(p.x)-.09,max(-.055-p.y,p.y-h));float bande=max(abs(p.x)-.09,abs(p.y+.074)-.01);return min(d,bande);}
float pion(vec2 p){float t=length(p-vec2(0.,.07))-.036;float l=.022+.04*smoothstep(.03,-.07,p.y);float c=max(abs(p.x)-l,max(-.075-p.y,p.y-.04));float b=max(abs(p.x)-.07,abs(p.y+.085)-.014);return min(min(t,c),b);}
vec4 papier(vec2 m){vec2 k=vec2(.44,.6);float ray=smoothstep(-.06,.06,sin(m.x/k.x*6.2831853));vec3 c=mix(vec3(.965,.80,.615),vec3(.95,.755,.565),ray);
  vec2 u=m/k;vec2 a=(fract(u)-.5)*k,b=(fract(u+.5)-.5)*k;float d=min(couronne(a),pion(b));float l=abs(abs(a.x)/k.x+abs(a.y)/k.y-.5)*.34-.003;float g=max(seuil(d),seuil(l)*.75);float pt=seuil(length(vec2(abs(a.x)-k.x*.25,abs(a.y)-k.y*.25))-.014);
  c=mix(c,vec3(.845,.50,.36),max(g,pt)*.62);c*=.96+.07*fbm(m*3.,64.);return vec4(c,mix(.82,.5,g));}`;
const face = (l: number) => `${PAPIER}void main(){vec2 m=vec2((vUv.x-.5)*${l.toFixed(1)},vUv.y*${H.toFixed(1)});gl_FragColor=papier(m);}`;
export const COULOIR: PlanLieu = { nom: "couloir-portes", sol: PARQUET, pasSol: 2.1, mur: face(L), tailleMur: [L, H], toile: face(P), tailleToile: [P, H], origineToile: [0, H / 2, 3], cone: 0, ombre: [2, 11], poussiere: { boite: [[-3, 0.3, -2.8], [3, 4.4, 3.5]], c: 0xffe3b0 } };
export const REFLETS_COULOIR: Carte[] = [[0xffe2b0, 13, [-2, 5, 5], 2.6, 2.6], [0xffd9a8, 2.4, [-5, 2.6, 0], 7, 4], [0xffcfa0, 2.4, [5, 2.6, 0], 7, 4], [0xffb25a, 7, [-4, 2.5, 1.2], 0.5, 1], [0xffb25a, 7, [4, 2.5, 1.2], 0.5, 1], [0xfff0d8, 1.1, [0, 6, 1], 12, 12], [0xd9a468, 0.7, [0, -0.6, 1], 14, 14], [0xffe4c4, 1.5, [0, 3, 9], 10, 6], [0xffc2cf, 2.2, [-1.2, 1.6, -4], 1.2, 2.6], [0xb8efe6, 2.2, [1.2, 1.6, -4], 1.2, 2.6]];
/** Les portraits vivants : l'ovale entre les portes, puis les loges du fond et des côtés. */
export const PORTRAITS: Siege[] = [{ x: 0, y: 1.27, z: -2.86, cap: 0, e: 0.88 }, ...[-1, 1].flatMap((s): Siege[] => [{ x: s * 3.12, y: 1.43, z: -2.76, cap: -s * 0.25 }, { x: s * 3.96, y: 1.43, z: -1.7, cap: -s * 1.2 }])];
