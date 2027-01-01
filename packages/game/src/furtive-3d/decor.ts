import { Color, Group, Mesh, MeshBasicMaterial, PMREMGenerator, PlaneGeometry, PointLight, Scene, SpotLight, Vector3, type WebGLRenderTarget, type WebGLRenderer } from "three";
import { faisceau, poussiere } from "../trois-d/effets";
import type { Pieces } from "../trois-d/lire";
import { matiere, peint, type Commun } from "../trois-d/matiere";
import { REFLETE, type Rendu } from "../trois-d/rendu";

/** Parquet de gymnase : lames, joints, fil du bois ; l'alpha garde la rugosité. Huit mètres de côté, se répète. */
const PARQUET = /* glsl */ `void main(){vec2 p=vUv*8.;float l=floor(p.x/.11),x=fract(p.x/.11);float d=h21(vec2(mod(l,73.),3.))*1.9;float y=(p.y+d)/2.,n=floor(y);float id=h21(vec2(mod(l,73.),mod(n,4.)+.5));y=fract(y);
  float g=fbm(vec2(p.x*9.+id*17.,p.y*.55+id*9.),512.);float an=.5+.5*sin((p.x*26.+fbm(vec2(p.x*3.+id*5.,p.y*.7),512.)*9.)*2.);
  vec3 c=mix(vec3(.47,.27,.13),vec3(.66,.43,.23),id);c=mix(c*.62,c*1.14,g);c*=.9+.14*an;c=mix(c,c*vec3(1.05,.86,.74),step(.82,id)*.6);
  float j=smoothstep(0.,.05,x)*smoothstep(1.,.95,x)*smoothstep(0.,.003,y)*smoothstep(1.,.997,y);c*=mix(.34,1.,j);
  float s=fbm(vUv*5.,5.);float us=smoothstep(.5,.75,s);gl_FragColor=vec4(c*(.94+.1*s),clamp(.25+us*.2+(1.-j)*.4+(g-.5)*.1,0.,1.));}`;
/** Mur du fond : enduit ocre, soubassement jade, et la grande cible peinte à même le mur. Seize mètres sur huit. */
const MUR = /* glsl */ `void main(){vec2 p=vec2(vUv.x*16.-8.,vUv.y*8.);float a=fbm(vUv*vec2(14.,7.),64.),b=fbm(vUv*vec2(60.,30.)+3.,64.),e=vn(vUv*vec2(420.,210.),512.);
  vec2 q=p/vec2(.42,.2);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);float j=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y);float id=h21(floor(q)+7.);
  vec3 c=vec3(.86,.58,.16)*(.86+.22*a)*(.95+.09*id);float r=.72;
  float d=length(p-vec2(0.,3.35))+ (b-.5)*.018;float k=d/.64;vec3 rg=mod(floor(k),2.)<.5?vec3(.74,.1,.05):vec3(.93,.87,.74);if(k<1.)rg=vec3(.78,.1,.05);float in_=smoothstep(3.2,3.19,d);rg*=.84+.26*a;rg*=.96+.07*id;r=mix(r,.55,in_);c=mix(c,rg,in_);
  float lz=smoothstep(.012,.0,abs(fract(k)-.0)*.64)+smoothstep(.012,.0,abs(fract(k)-1.)*.64);c=mix(c,c*.6,lz*in_*.5);
  float ec=smoothstep(.6,.72,b*.55+a*.5+(1.-j)*.05);c=mix(c,vec3(.66,.56,.43)*(.8+.3*b),ec*.85);r=mix(r,.92,ec);
  if(p.y<1.9){c=vec3(.05,.33,.27)*(.82+.3*a)*(.97+.05*id);r=.45;float t=smoothstep(.62,.78,b*.5+a*.3+.35*smoothstep(.5,0.,p.y));c=mix(c,vec3(.42,.36,.28),t*.7);}
  float cou=smoothstep(.55,.9,vn(vec2(p.x*3.1,p.y*.22),512.))*smoothstep(8.,2.,p.y);c*=1.-.28*cou*a;
  c*=mix(.72,1.,j);c*=.95+.1*e;c*=mix(.72,1.,smoothstep(0.,.5,p.y));gl_FragColor=vec4(c,r);}`;

export type Gymnase = { groupe: Group; poursuite: SpotLight; eclat: PointLight; /** Cône visible de la poursuite. */ cone: Mesh; teinte: Color; lueurCone: Color; avance(t: number): void; detruit(): void };
export type PlanLampe = { p: [number, number, number]; vers: [number, number, number]; c: [number, number, number]; force: number; angle: number; doux: number };

/** Monte le gymnase : décor éclairé d'avance, poursuite en vraies ombres, rais de lune, poussière. */
export function gymnase(r: Rendu, scene: Scene, c: Commun, p: Pieces, temps: { value: number }): Gymnase {
  const gl = r.gl, q = r.r, petit = q.niveau === "legere", texs: WebGLRenderTarget[] = [peint(gl, petit ? 512 : 1024, petit ? 512 : 1024, PARQUET), peint(gl, petit ? 1024 : 2048, petit ? 512 : 1024, MUR, { repete: false })], g = new Group(), teinte = new Color(1, 1, 1), d = { sol: { value: texs[0]!.texture }, mur: { value: texs[1]!.texture }, teinte: { value: teinte } };
  const m = matiere(c, { fin: q.fin, decor: d }), ms = q.reflet ? matiere(c, { fin: q.fin, decor: { ...d, reflet: { image: r.reflet, actif: r.refletOn, ecran: r.ecran } } }) : m;
  for (const [n, geo] of Object.entries(p.geo)) { const x = new Mesh(geo, n === "sol" ? ms : m); x.receiveShadow = true; x.castShadow = false; if (n !== "sol") x.layers.enable(REFLETE); x.matrixAutoUpdate = false; g.add(x); }
  const L = p.plus.lampe as PlanLampe, s = new SpotLight(new Color(...L.c), L.force, 0, L.angle, L.doux, 2); s.position.set(...L.p); s.target.position.set(...L.vers); s.castShadow = true; s.shadow.mapSize.set(q.ombre, q.ombre); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.022; s.shadow.radius = petit ? 1.5 : 2.6; s.shadow.camera.near = 3; s.shadow.camera.far = 14; g.add(s, s.target);
  const e = new PointLight(0xffb060, 0, 9, 1.8); g.add(e); for (const l of [s, e]) l.layers.enableAll();
  const a = new Vector3(...L.p), b = new Vector3(...L.vers), bout = b.clone().add(b.clone().sub(a).normalize().multiplyScalar(1.4)), lueurCone = new Color(...L.c), cone = faisceau(a, bout, 0.14, Math.tan(L.angle * 0.86) * a.distanceTo(bout), lueurCone, 0.16, temps); g.add(cone);
  const lune = new Color(0.35, 0.52, 1); for (const z of [-3.2, 0.2, 3.6]) { const f = faisceau(new Vector3(-8.4, 6, z), new Vector3(-2.4, 0.4, z - 1), 0.9, 1.25, lune, 0.1, temps); f.scale.x = 1; g.add(f); }
  if (q.poussiere) g.add(poussiere(q.poussiere, [new Vector3(-5, 0.2, -4), new Vector3(5, 6, 6)], a, b, L.angle, temps, { value: Math.min(globalThis.devicePixelRatio || 1, q.dpr) }, { value: new Color(1, 0.85, 0.62) }));
  scene.add(g); return { groupe: g, poursuite: s, eclat: e, cone, teinte, lueurCone, avance() {}, detruit() { texs.forEach((x) => x.dispose()); m.dispose(); if (ms !== m) ms.dispose(); g.traverse((o) => { const x = o as Mesh; x.geometry?.dispose(); }); s.shadow.map?.dispose(); } };
}
/** Petites cartes de lumière : ce que le métal et le vernis renvoient. */
export function reflets(gl: WebGLRenderer): { tex: WebGLRenderTarget } {
  const e = new Scene(); e.background = new Color(0x0a0810); const k = (c: number, f: number, p: [number, number, number], w: number, h: number) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(f), side: 2, toneMapped: false })); m.position.set(...p); m.lookAt(0, 1.5, 0); e.add(m); };
  k(0xffdca8, 26, [3, 7, 5], 2.2, 2.2); for (const z of [-3.2, 0.2, 3.6]) k(0x86a9ff, 5, [-7.5, 5, z], 1.5, 4); k(0xff9a50, 7, [4.6, 5.6, -2.6], 1.2, 0.8); k(0xff9a50, 7, [4.6, 5.6, 2.6], 1.2, 0.8); k(0xd89a40, 0.55, [0, 3.5, -5], 15, 6); k(0x7a4a28, 0.5, [0, -0.4, 0], 20, 20); k(0xff5a28, 2.2, [6.8, 1.6, -3], 1.5, 2.5); k(0xbba27a, 0.35, [0, 3, 9], 14, 5);
  const p = new PMREMGenerator(gl), tex = p.fromScene(e, 0.02); p.dispose(); return { tex };
}
