import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Mesh, NearestFilter, PlaneGeometry, ShaderMaterial, SphereGeometry, type Material } from "three";
import type { Carte, PlanLieu } from "../trois-d/lieu";
import { BRUIT } from "../trois-d/matiere";

/** La ligne de but et le point de tir, sur l'axe du terrain. La cage : 4,6 m sur 2,15. */
export const BUT = -4, POINT = 2, CAGE = { l: 2.3, h: 2.15, p: 1.05 } as const;
export const LAVE = new Color(1, 0.3, 0.06), CITRON = new Color(0.7, 1, 0.06), CIEL = new Color(0.2, 0.62, 1), BRAISE = new Color(1, 0.36, 0.08), CHAUX = new Color(1, 0.95, 0.85), CENDRE = new Color(0.07, 0.055, 0.06);

/** Piste de latérite : grains coulés, joints de dalle, zones mouillées par la vapeur ; l'alpha garde la rugosité. */
const LATERITE = /* glsl */ `void main(){vec2 p=vUv*8.;float a=fbm(vUv*6.,6.),b=fbm(vUv*40.+3.,40.),g=vn(vUv*512.,512.),g2=vn(vUv*256.+9.,256.);
  vec3 c=mix(vec3(.43,.135,.052),vec3(.66,.235,.095),a*.7+.3*b);c*=.8+.24*g*g2+.1*g;c=mix(c,vec3(.25,.075,.045),smoothstep(.62,.3,b)*.55);
  float gr=step(.86,h21(floor(vUv*420.)));c=mix(c,vec3(.72,.36,.2),gr*.13);
  vec2 d=abs(fract(p/2.+.5)-.5)*2.;float j=min(smoothstep(0.,.008,d.x),smoothstep(0.,.008,d.y));c*=mix(.42,1.,j);
  float m=smoothstep(.5,.66,fbm(vUv*3.+.37,3.)+.1*(b-.5));c*=1.-.45*m;gl_FragColor=vec4(c,mix(.74-.16*b,.07+.06*b,m)+(1.-j)*.15);}`;
/** Lignes à la chaux, usées ; ronds du point de tir, comme des couloirs de piste. */
const TRACE = /* glsl */ `vec2 P=vec2(vLoc.x,vLoc.z);float fw=fwidth(P.x)+fwidth(P.y),us=smoothstep(.12,.5,dt_g+q.r*.35);
#define L(d,w) (1.-smoothstep(w,w+fw+.004,abs(d)))
float ax=abs(P.x),B=max(L(P.y+4.,.05)*step(ax,6.6),max(L(ax-6.6,.04),max(L(ax-3.5,.04)*step(-4.,P.y)*step(P.y,.5),L(P.y-.5,.04)*step(ax,3.5))));
float r=length(P-vec2(0.,2.)),R=max(L(r-.62,.03),max(L(r-1.02,.03),L(r-1.42,.03)))*step(.06,abs(atan(P.x,P.y-2.)));B=max(B,1.-smoothstep(.085,.1,r));
base=mix(base,vec3(.86,.82,.73),B*us*.92);rough=mix(rough,.6,B*us*.7);base=mix(base,vec3(.62,.9,.05),R*us*.8);`;
export const CRATERE: PlanLieu = { nom: "cratere", sol: LATERITE, trace: TRACE, cone: 0.04, poussiere: { boite: [[-9, -0.6, -11], [9, 6.5, 8]], c: 0xff7a30 }, ombre: [6, 24] };
export const REFLETS: Carte[] = [[0xe6f0ff, 22, [-5, 9, 8], 2.4, 1.4], [0xe6f0ff, 13, [0, 8, -9.5], 9, 0.7], [0xe6f0ff, 9, [0, 8, 9.5], 9, 0.7], [0xa9b9e6, 0.85, [0, 4, 13], 18, 8], [0xa9b9e6, 0.9, [0, 4, -13], 18, 8], [0xff5a14, 2, [-11, 0.5, -9], 3, 6], [0xff5a14, 1.8, [12, 0.5, -6], 3, 6], [0xff5a14, 2, [11, 0.5, 9], 3, 5], [0xc8471a, 0.55, [0, -3, 0], 26, 26], [0x2a3c8c, 1.1, [0, 14, 0], 26, 26]];

const BASE_V = "varying vec2 vUv;varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vP=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
/** La lave : croûte noire qui dérive, veines blanches de chaleur ; elle coule vers le bas sur les pentes. */
export const lave = (temps: { value: number }, force: { value: number }) => new ShaderMaterial({ uniforms: { temps, force }, side: DoubleSide, toneMapped: false, vertexShader: "varying vec3 vP;varying vec3 vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec3 vP;varying vec3 vN;uniform float temps;uniform float force;${BRUIT}
void main(){float mur=smoothstep(.35,.75,1.-abs(normalize(vN).y));vec2 a=vP.xz*.42+vec2(temps*.02,temps*.012),b=vec2((vP.x+vP.z)*.9,vP.y*.26+temps*.34);vec2 p=mix(a,b,mur);
  vec2 w=vec2(fbm(p*1.3+temps*.015,64.),fbm(p*1.3+7.3,64.));float n=fbm(p*1.7+w*1.9,64.),v=abs(fbm(p*2.3+w*1.4+3.,64.)-.5)*2.;
  float ch=smoothstep(.62,.28,n)+.9*pow(1.-v,7.);ch=mix(ch*.85,ch*.78+.1+.22*smoothstep(.45,.8,fbm(vec2(p.x*2.6,p.y*.5),64.)),mur);float bord=smoothstep(26.,9.,length(vP.xz));
  vec3 c=mix(vec3(.02,.006,.008),vec3(.85,.07,.008),smoothstep(.08,.5,ch));c=mix(c,vec3(1.7,.42,.04),smoothstep(.42,.9,ch));c=mix(c,vec3(3.2,1.7,.42),smoothstep(.86,1.45,ch));
  gl_FragColor=vec4(c*force*mix(.55+.45*bord,.62,mur),1.);}` });
/** Le ciel au-dessus du cratère : bleu de nuit, étoiles, fumées rougies par le bas. */
export function ciel(temps: { value: number }): Mesh {
  const m = new Mesh(new SphereGeometry(48, 24, 16), new ShaderMaterial({ uniforms: { temps }, side: BackSide, depthWrite: false, toneMapped: false, vertexShader: BASE_V, fragmentShader: `varying vec3 vP;uniform float temps;${BRUIT}
void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=mix(vec3(.05,.085,.24),vec3(.008,.014,.07),smoothstep(.1,.85,h));vec2 q=d.xz/(h+.35);float f=fbm(q*1.6+vec2(temps*.006,-temps*.01)+8.,64.),g=fbm(q*3.4-temps*.012+3.,64.);float s=smoothstep(.42,.72,f*.7+g*.35);
  c=mix(c,mix(vec3(.42,.1,.045),vec3(.03,.035,.1),smoothstep(.15,.75,h+.15*g)),s*.85);vec2 e=floor(d.xz/(h+.4)*90.);float k=h21(e+40.);vec2 u=fract(d.xz/(h+.4)*90.)-.5;c+=vec3(.9,.95,1.2)*step(.985,k)*smoothstep(.22,0.,length(u))*(1.-s)*smoothstep(.15,.4,h);gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
/** Le filet : une nappe qui suit l'arrière de la cage. `choc` : point frappé et force ; il se creuse, puis tremble. */
export function filet(choc: { value: [number, number, number, number] }): Mesh {
  const { l: L, h: H, p: P } = CAGE, prof: [number, number][] = [[0, H], [-P * 0.5, H - 0.05], [-P * 0.92, H * 0.55], [-P, 0.03]], cum = [0]; for (let i = 1; i < 4; i++) cum.push(cum[i - 1]! + Math.hypot(prof[i]![0] - prof[i - 1]![0], prof[i]![1] - prof[i - 1]![1])); const T = cum[3]!;
  const at = (s: number): [number, number] => { const d = s * T; let i = 1; while (i < 3 && d > cum[i]!) i++; const k = (d - cum[i - 1]!) / (cum[i]! - cum[i - 1]!); return [prof[i - 1]![0] + (prof[i]![0] - prof[i - 1]![0]) * k, prof[i - 1]![1] + (prof[i]![1] - prof[i - 1]![1]) * k]; };
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [], nx = 36, ny = 22; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [z, y] = at(j / ny), x = -L + (i / nx) * 2 * L; pos.push(x, y, z); uv.push(x, (j / ny) * T); const e = at(Math.min(1, j / ny + 0.03)), f = at(Math.max(0, j / ny - 0.03)), q = Math.hypot(e[0] - f[0], e[1] - f[1]); nor.push(0, -(e[0] - f[0]) / q, (e[1] - f[1]) / q); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  for (const s of [-1, 1]) { const o = pos.length / 3; for (let j = 0; j <= 10; j++) for (const k of [0, 1]) { const [z, y] = at(0.02 + (j / 10) * 0.98); pos.push(s * L, y, k ? z : 0); uv.push(k ? z : 0, y); nor.push(s, 0, 0); } for (let j = 0; j < 10; j++) { const a = o + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setIndex(idx);
  const m = new Mesh(g, new ShaderMaterial({ uniforms: { choc }, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, vertexShader: "varying vec2 u;varying float k;varying float pr;uniform vec4 choc;void main(){u=uv;vec3 p=position;float d=length(p-choc.xyz);k=choc.w*exp(-d*d*1.7)*step(abs(normal.x),.5);p+=vec3(0.,.12,-1.)*k;vec4 q=modelViewMatrix*vec4(p,1.);pr=-q.z;gl_Position=projectionMatrix*q;}",
    fragmentShader: "varying vec2 u;varying float k;varying float pr;void main(){vec2 q=vec2(u.x+u.y,u.x-u.y)/.17;vec2 f=abs(fract(q)-.5),w=fwidth(q);float e=.034;vec2 l=smoothstep(.5-e-w,vec2(.5-e*.4),f);float a=max(l.x,l.y);a*=mix(1.,.45,smoothstep(.25,.9,max(w.x,w.y)));gl_FragColor=vec4(mix(vec3(.62,.68,.82),vec3(1.1,1.05,.9),clamp(abs(k)*2.,0.,1.)),a*mix(.2,.55,smoothstep(1.,4.5,pr)));}" })); m.position.z = BUT; m.frustumCulled = false; m.renderOrder = 2; return m;
}

const POLICE: Record<string, string[]> = { "-": ["000", "000", "000", "111", "000", "000", "000"], "/": ["001", "001", "010", "010", "010", "100", "100"], ":": ["0", "0", "1", "0", "0", "1", "0"], "?": ["01110", "11011", "00011", "00110", "00100", "00000", "00100"], "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"], "x": ["00000", "00000", "11011", "01110", "01110", "11011", "00000"],  "0": ["01110", "11011", "11011", "11011", "11011", "11011", "01110"], "1": ["00110", "01110", "00110", "00110", "00110", "00110", "01111"], "2": ["01110", "11011", "00011", "00110", "01100", "11000", "11111"], "3": ["11110", "00011", "00011", "01110", "00011", "00011", "11110"], "4": ["00111", "01111", "11011", "11011", "11111", "00011", "00011"], "5": ["11111", "11000", "11110", "00011", "00011", "11011", "01110"], "6": ["01110", "11000", "11000", "11110", "11011", "11011", "01110"], "7": ["11111", "00011", "00110", "00110", "01100", "01100", "01100"], "8": ["01110", "11011", "11011", "01110", "11011", "11011", "01110"], "9": ["01110", "11011", "11011", "01111", "00011", "00011", "01110"] };
/** Une plaque d'ampoules : `l` sur `h` points, que l'on allume un à un. */
export class Ampoules {
  private d: Uint8Array; private tex: DataTexture; readonly mat: ShaderMaterial; readonly eclat = { value: 1 };
  constructor(readonly l: number, readonly h: number) {
    this.d = new Uint8Array(l * h * 4); this.tex = new DataTexture(this.d, l, h); this.tex.magFilter = this.tex.minFilter = NearestFilter; this.tex.needsUpdate = true;
    this.mat = new ShaderMaterial({ uniforms: { t: { value: this.tex }, e: this.eclat }, toneMapped: false, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float e;void main(){vec2 n=vec2(${l}.,${h}.),q=u*n,f=fract(q)-.5;vec3 c=texture2D(t,(floor(q)+.5)/n).rgb;c*=c;float w=fwidth(q.x),r=length(f);float p=mix(1.-smoothstep(.36-w*.5,.36+w*.5,r),.42,smoothstep(.5,1.1,w));gl_FragColor=vec4(vec3(.008,.009,.016)+p*(vec3(.018,.02,.03)+c*2.3*e)+c*.1*e,1.);}` });
  }
  /** Une plaque de `w` mètres de large, à poser où l'on veut. */
  plaque(w: number): Mesh { return new Mesh(new PlaneGeometry(w, (w * this.h) / this.l), this.mat); }
  pt(x: number, y: number, c: readonly number[]) { if (x < 0 || y < 0 || x >= this.l || y >= this.h) return; const i = ((this.h - 1 - y) * this.l + x) * 4; this.d[i] = c[0]!; this.d[i + 1] = c[1]!; this.d[i + 2] = c[2]!; this.d[i + 3] = 255; }
  /** Chiffres, et quelques signes : « ? », « : », « × ». */
  texte(t: string, x: number, y: number, k: number, c: readonly number[]) { let a0 = x; for (const h of t) { const g = POLICE[h]; if (!g) { a0 += 3 * k; continue; } g.forEach((l, j) => [...l].forEach((b, a) => { if (b === "1") for (let u = 0; u < k; u++) for (let v = 0; v < k; v++) this.pt(a0 + a * k + u, y + j * k + v, c); })); a0 += (g[0]!.length + 1) * k; } }
  largeur(t: string, k: number) { return [...t].reduce((n, h) => n + ((POLICE[h]?.[0]!.length ?? 2) + 1) * k, -k); }
  efface() { this.d.fill(0); } montre() { this.tex.needsUpdate = true; } libere() { this.tex.dispose(); this.mat.dispose(); }
}
/** Le tableau à ampoules : deux grands chiffres, et une rangée de ronds par tireur, un rond par tir. */
export class Tableau extends Ampoules {
  readonly mailles: Mesh[];
  constructor() { super(56, 18); this.mailles = [[-8.74, 0], [8.94, Math.PI]].map(([z, ry]) => { const m = this.plaque(4.2); m.position.set(0, 4.45, z!); m.rotation.y = ry!; return m; }); }
  /** `gauche`, `droite` : scores ; `tirs` : par camp, 1 marqué, 0 manqué, -1 pas encore tiré. */
  ecrit(gauche: number, droite: number, tirs: [number[], number[]] = [[], []]) {
    this.efface(); const A = [224, 255, 70], B = [110, 210, 255], R = [255, 96, 40], g = [90, 92, 110], n = (x: number) => String(Math.max(0, Math.min(99, x))); this.texte(n(gauche), gauche > 9 ? 1 : 7, 1, 2, A); this.texte(n(droite), droite > 9 ? 32 : 39, 1, 2, B); this.texte(":", 27, 2, 1, [255, 240, 210]); this.texte(":", 28, 2, 1, [255, 240, 210]);
    tirs.forEach((l, s) => l.forEach((q, i) => { const x0 = (s ? 38 : 6) + i * 4 + Math.round((5 - l.length) * 1.4); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) this.pt(x0 + a!, 16 + b!, q < 0 ? g.map((z) => z * 0.45) : q ? (s ? B : A) : R); })); this.montre();
  }
  /** Un nombre sur un autre : « 24 / 100 ». */
  compte(a: number, c = [224, 255, 70]) { this.efface(); const t = String(a); this.texte(t, Math.round((56 - this.largeur(t, 2)) / 2), 2, 2, c); this.montre(); }
  detruit() { this.libere(); for (const m of this.mailles) m.geometry.dispose(); }
}
/** Cible peinte dans l'air : des couloirs de lumière qui se resserrent. `vif` : 0 au repos, 1 visé. */
export function couloirs(temps: { value: number }, c: Color, vif: { value: number }, r = 0.34): Mesh {
  const m = new Mesh(new PlaneGeometry(r * 2, r * 2), new ShaderMaterial({ uniforms: { temps, c: { value: c }, vif }, transparent: true, depthWrite: false, depthTest: false, side: DoubleSide, blending: AdditiveBlending, toneMapped: false, vertexShader: "varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 u;uniform float temps;uniform float vif;uniform vec3 c;void main(){float r=length(u),w=fwidth(r)+.01,a=0.;for(int i=0;i<3;i++){float q=.92-.25*float(i)-.05*vif*(1.+sin(temps*7.-float(i)*1.4));a+=(1.-smoothstep(.022,.022+w,abs(r-q)))*(1.-.18*float(i));}float s=smoothstep(.0,.02,abs(fract(atan(u.y,u.x)/6.2831853*3.+temps*(.06+.3*vif))-.5)-.06);a*=s;a+=smoothstep(.09,.02,r)*1.2+.16*vif*(1.-smoothstep(.2,1.,r));gl_FragColor=vec4(c*a*(.55+1.6*vif),1.);}" })); m.renderOrder = 7; return m;
}
/** Le liseré : un fil de lumière posé sur le contour du corps. Ni flamme ni fumée ; jamais sur le visage ni les mains. */
export const auraMat = (temps: { value: number }, force: { value: number }, c: { value: Color }): Material => new ShaderMaterial({ uniforms: { temps, force, c }, transparent: true, depthWrite: false, side: BackSide, blending: AdditiveBlending, toneMapped: false,
  vertexShader: "uniform float force;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);vec3 N=normalize(mat3(modelMatrix)*normal+vec3(0.,1e-4,0.));p.xyz+=N*(.004+.009*force);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: "varying vec3 w;uniform float temps;uniform float force;uniform vec3 c;void main(){float l=.72+.28*sin(w.y*7.-temps*5.);gl_FragColor=vec4(c*l*force*.95,1.);}" });
