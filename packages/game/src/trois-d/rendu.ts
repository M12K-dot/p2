import { Color, DepthTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, NoToneMapping, OrthographicCamera, PCFShadowMap, Plane, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer, type Object3D, type PerspectiveCamera } from "three";
import type { Reglage } from "./qualite";

/** Ce que l'étalonnage d'un univers peut régler : chaque univers garde ainsi son image à lui. */
export type Etalonnage = { exposition: number; contraste: number; saturation: number; ombres: [number, number, number]; lumieres: [number, number, number]; vignette: number; halo: number; grain: number };
export const NEUTRE: Etalonnage = { exposition: 1, contraste: 1.04, saturation: 1.08, ombres: [0.02, 0, 0.035], lumieres: [1.02, 1, 0.96], vignette: 0.5, halo: 0.9, grain: 0.022 };

const VERT = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
const passe = (frag: string, uniforms: Record<string, { value: unknown }>, defines: Record<string, unknown> = {}) => new ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader: `precision highp float;varying vec2 vUv;${frag}`, depthTest: false, depthWrite: false, toneMapped: false });
const REDUIT = /* glsl */ `uniform sampler2D t;uniform vec2 px;uniform float seuil;
void main(){vec3 a=texture2D(t,vUv).rgb*4.;a+=texture2D(t,vUv+px*vec2(1,1)).rgb;a+=texture2D(t,vUv+px*vec2(-1,1)).rgb;a+=texture2D(t,vUv+px*vec2(1,-1)).rgb;a+=texture2D(t,vUv+px*vec2(-1,-1)).rgb;a/=8.;
if(seuil>0.){a=min(a,vec3(24.));float l=max(a.r,max(a.g,a.b));a*=smoothstep(seuil*.55,seuil*1.8,l);}gl_FragColor=vec4(a,1.);}`;
const MONTE = /* glsl */ `uniform sampler2D t;uniform sampler2D bas;uniform vec2 px;uniform float k;
void main(){vec3 a=vec3(0.);a+=texture2D(bas,vUv+px*vec2(-1,-1)).rgb+texture2D(bas,vUv+px*vec2(1,-1)).rgb+texture2D(bas,vUv+px*vec2(-1,1)).rgb+texture2D(bas,vUv+px*vec2(1,1)).rgb;a+=2.*(texture2D(bas,vUv+px*vec2(0,-1)).rgb+texture2D(bas,vUv+px*vec2(0,1)).rgb+texture2D(bas,vUv+px*vec2(-1,0)).rgb+texture2D(bas,vUv+px*vec2(1,0)).rgb);a+=4.*texture2D(bas,vUv).rgb;gl_FragColor=vec4(texture2D(t,vUv).rgb+a/16.*k,1.);}`;
/** Image finale : flou de mouvement, halo, étalonnage, vignette, grain. */
const FINAL = /* glsl */ `uniform sampler2D tImage;uniform sampler2D tHalo;uniform sampler2D tProf;uniform sampler2D tVit;uniform mat4 reproj;uniform float obtur;uniform float temps;uniform float halo;uniform float expo;uniform float contraste;uniform float satur;uniform vec3 ombres;uniform vec3 lumieres;uniform float vignette;uniform float grain;uniform float choc;uniform vec2 centre;uniform vec3 voile;uniform float voileA;uniform vec2 taille;uniform float net;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 film(vec3 x){x*=expo;vec3 a=x*(2.51*x+.03),b=x*(2.43*x+.59)+.14;return clamp(a/b,0.,1.);}
void main(){vec2 uv=vUv;vec3 c;
#if FLOU>0
  float z=texture2D(tProf,uv).r;vec4 q=reproj*vec4(uv*2.-1.,z*2.-1.,1.);vec2 v=(uv-(q.xy/q.w*.5+.5));
  #ifdef VITESSE
  vec4 o=texture2D(tVit,uv);if(o.a<.5){vec2 e=2.5/taille;vec4 m=o;for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 s=texture2D(tVit,uv+vec2(cos(a),sin(a))*e*(i%2==0?4.:9.));if(s.a>.5&&dot(s.xy,s.xy)>dot(m.xy,m.xy))m=s;}o=m;}if(o.a>.5)v=o.xy;
  #endif
  v=v*obtur+(uv-centre)*choc*.09;float l=length(v*taille);float mx=taille.y*.055;if(l>mx)v*=mx/l;
  if(l>.75){float j=h(gl_FragCoord.xy+temps)-.5;vec3 s=vec3(0.);for(int i=0;i<FLOU;i++){float t=(float(i)+j+.5)/float(FLOU)-.5;s+=min(texture2D(tImage,uv+v*t).rgb,vec3(20.));}c=s/float(FLOU);}else c=texture2D(tImage,uv).rgb;
#else
  c=texture2D(tImage,uv).rgb;
#endif
  if(choc>.01){vec2 d=(uv-centre)*choc*.012;c.r=mix(c.r,texture2D(tImage,uv+d).r,.8);c.b=mix(c.b,texture2D(tImage,uv-d).b,.8);}
  c+=texture2D(tHalo,uv).rgb*halo;
  c=film(c);c=pow(c,vec3(1./2.2));
  float g=dot(c,vec3(.299,.587,.114));c=mix(vec3(g),c,satur);c=(c-.5)*contraste+.5;c=mix(c+ombres*(1.-g),c*lumieres,smoothstep(0.,.8,g));
  vec2 p=(uv-.5)*vec2(1.,1.05);c*=1.-vignette*smoothstep(.28,.95,length(p)*1.25);
  c=mix(c,voile,voileA);c+=(h(gl_FragCoord.xy*.73+temps*7.)-.5)*grain;gl_FragColor=vec4(c,1.);}`;
const VITV = "uniform mat4 avant;uniform mat4 pvAvant;uniform mat4 pv;varying vec4 a;varying vec4 b;void main(){vec4 w=modelMatrix*vec4(position,1.);a=pv*w;b=pvAvant*avant*vec4(position,1.);gl_Position=a;}";
const VITF = "precision highp float;varying vec4 a;varying vec4 b;void main(){vec2 v=(a.xy/a.w-b.xy/max(b.w,.01))*.5;gl_FragColor=vec4(v,0.,1.);}";

/** Couche des objets qui bougent : eux seuls ont leur propre flou. */
export const MOBILE = 2;
/** Couche de ce que le parquet reflète. */
export const REFLETE = 3;

/**
 * La chaîne d'image commune aux univers en 3D : image à grande dynamique, reflet du sol, halo, flou de
 * mouvement de la caméra et des objets, étalonnage. Rien ici ne connaît un univers.
 */
export class Rendu {
  readonly gl: WebGLRenderer; W = 1; H = 1;
  /** Effets ponctuels, ramenés à zéro par la scène. */
  choc = 0; readonly centre = new Vector2(0.5, 0.5); readonly voile = new Color(0, 0, 0); voileA = 0; obturateur = 0.55; grade: Etalonnage = { ...NEUTRE };
  readonly reflet = { value: null as unknown }; readonly refletOn = { value: 0 }; readonly ecran = { value: new Vector2(1, 1) };
  private img!: WebGLRenderTarget; private vit: WebGLRenderTarget | null = null; private mir: WebGLRenderTarget | null = null; private bas: WebGLRenderTarget[] = []; private haut: WebGLRenderTarget[] = [];
  private q: Mesh; private s = new Scene(); private cam = new OrthographicCamera(); private reduit: ShaderMaterial; private monte: ShaderMaterial; private fin!: ShaderMaterial; private vm: ShaderMaterial; private pv = new Matrix4(); private pvAvant = new Matrix4(); private inv = new Matrix4(); private premier = true; private tour = 0; private mobiles = new Map<Object3D, Matrix4>();
  constructor(canvas: HTMLCanvasElement, public r: Reglage, contexte?: WebGL2RenderingContext) {
    this.gl = new WebGLRenderer({ canvas, context: contexte, antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }); this.gl.toneMapping = NoToneMapping; this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = PCFShadowMap; this.gl.shadowMap.autoUpdate = true; this.gl.info.autoReset = false;
    this.reduit = passe(REDUIT, { t: { value: null }, px: { value: new Vector2() }, seuil: { value: 0 } }); this.monte = passe(MONTE, { t: { value: null }, bas: { value: null }, px: { value: new Vector2() }, k: { value: 1 } });
    this.vm = new ShaderMaterial({ vertexShader: VITV, fragmentShader: VITF, uniforms: { avant: { value: new Matrix4() }, pv: { value: new Matrix4() }, pvAvant: { value: new Matrix4() } }, toneMapped: false });
    this.q = new Mesh(new PlaneGeometry(2, 2), this.reduit); this.q.frustumCulled = false; this.s.add(this.q); this.solo.material = this.vm; this.finale();
  }
  private finale() {
    this.fin?.dispose();
    this.fin = passe(FINAL, Object.fromEntries(["tImage", "tHalo", "tProf", "tVit"].map((k) => [k, { value: null as unknown }]).concat([["reproj", { value: new Matrix4() }], ["obtur", { value: 0.5 }], ["temps", { value: 0 }], ["halo", { value: 1 }], ["expo", { value: 1 }], ["contraste", { value: 1 }], ["satur", { value: 1 }], ["ombres", { value: new Vector3() }], ["lumieres", { value: new Vector3(1, 1, 1) }], ["vignette", { value: 0.5 }], ["grain", { value: 0.02 }], ["choc", { value: 0 }], ["centre", { value: this.centre }], ["voile", { value: this.voile }], ["voileA", { value: 0 }], ["taille", { value: new Vector2() }], ["net", { value: 0 }]] as never)) as Record<string, { value: unknown }>, { FLOU: this.r.flou, ...(this.r.vitesse ? { VITESSE: 1 } : {}) });
  }
  regle(r: Reglage) { this.r = r; this.finale(); this.cadre(this.W, this.H, true); }
  cadre(w: number, h: number, force = false) {
    if (!force && w === this.W && h === this.H) return; this.W = w; this.H = h; this.jette();
    const d = Math.min(globalThis.devicePixelRatio || 1, this.r.dpr), W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)), hf = { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter };
    this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.ecran.value.set(W, H);
    const prof = this.r.flou ? new DepthTexture(W, H, UnsignedIntType) : undefined; if (prof) prof.minFilter = prof.magFilter = NearestFilter;
    this.img = new WebGLRenderTarget(W, H, { type: HalfFloatType, samples: this.r.lisse, depthBuffer: true, minFilter: LinearFilter, magFilter: LinearFilter, ...(prof ? { depthTexture: prof } : {}) });
    if (this.r.vitesse && this.r.flou) this.vit = new WebGLRenderTarget(W >> 1, H >> 1, { type: HalfFloatType, depthBuffer: true, minFilter: NearestFilter, magFilter: NearestFilter });
    if (this.r.reflet) { const a = Math.max(64, Math.round(W * this.r.reflet)), b = Math.max(64, Math.round(H * this.r.reflet)); this.mir = new WebGLRenderTarget(a, b, { type: HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); }
    this.reflet.value = this.mir?.texture ?? null; this.refletOn.value = this.mir ? 1 : 0;
    for (let i = 0, a = W >> 1, b = H >> 1; i < this.r.halo + 1; i++, a >>= 1, b >>= 1) { this.bas.push(new WebGLRenderTarget(Math.max(2, a), Math.max(2, b), hf)); if (i < this.r.halo) this.haut.push(new WebGLRenderTarget(Math.max(2, a), Math.max(2, b), hf)); }
    this.premier = true;
  }
  private jette() { this.img?.depthTexture?.dispose(); this.img?.dispose(); this.vit?.dispose(); this.mir?.dispose(); for (const x of [...this.bas, ...this.haut]) x.dispose(); this.bas = []; this.haut = []; this.vit = this.mir = null; }
  private tire(m: ShaderMaterial, vers: WebGLRenderTarget | null) { this.q.material = m; this.gl.setRenderTarget(vers); this.gl.render(this.s, this.cam); }
  /** Coupe franche : la caméra saute, sans traînée. */
  coupe() { this.premier = true; }

  private miroir = { cam: null as PerspectiveCamera | null, plan: new Plane(), p: new Vector4(), q: new Vector4(), mat: new Matrix4().makeScale(1, -1, 1), x: new Matrix4().makeScale(-1, 1, 1) };
  private reflechit(s: Scene, c: PerspectiveCamera) {
    if (!this.mir) return; const k = this.miroir, v = (k.cam ??= c.clone() as PerspectiveCamera); v.layers.disableAll(); v.layers.enable(REFLETE); v.matrixAutoUpdate = false; v.matrixWorldAutoUpdate = false;
    // caméra sous le parquet ; l'axe X retourné garde le sens des faces, le sol lira donc l'image à l'envers. Coupe au ras du sol (Lengyel).
    v.matrixWorld.copy(c.matrixWorld).premultiply(k.mat).multiply(k.x); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(c.projectionMatrix); const e = v.projectionMatrix.elements; e[8] = -e[8]!;
    k.plan.setComponents(0, 1, 0, -0.005).applyMatrix4(v.matrixWorldInverse); k.p.set(k.plan.normal.x, k.plan.normal.y, k.plan.normal.z, k.plan.constant); k.q.set((Math.sign(k.p.x) + e[8]!) / e[0]!, (Math.sign(k.p.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!); k.p.multiplyScalar(2 / k.p.dot(k.q)); e[2] = k.p.x; e[6] = k.p.y; e[10] = k.p.z + 1; e[14] = k.p.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const g = this.gl, sh = g.shadowMap.autoUpdate; g.shadowMap.autoUpdate = false; this.refletOn.value = 0; g.setRenderTarget(this.mir); g.clear(); g.render(s, v); this.refletOn.value = 1; g.shadowMap.autoUpdate = sh;
  }
  image(s: Scene, c: PerspectiveCamera, t: number, dt: number) {
    const g = this.gl; g.info.reset(); c.updateMatrixWorld(); s.updateMatrixWorld();
    // au niveau léger, les ombres se redessinent une image sur deux : un tiers des triangles en moins, sans que l'œil le voie
    const demi = this.r.niveau === "legere"; g.shadowMap.autoUpdate = !demi; if (demi) { g.shadowMap.needsUpdate = this.tour % 2 === 0; this.tour++; }
    // le reflet se sert de la carte d'ombre de l'image d'avant : invisible, et une passe de moins
    if (!this.premier) this.reflechit(s, c); g.setRenderTarget(this.img); g.render(s, c);
    this.pv.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); if (this.premier) { this.pvAvant.copy(this.pv); this.mobiles.clear(); }
    if (this.vit) this.vitesses(s);
    this.halo(); const u = this.fin.uniforms, e = this.grade; u.tImage!.value = this.img.texture; u.tHalo!.value = this.haut[0]!.texture; u.tProf!.value = this.img.depthTexture ?? null; u.tVit!.value = this.vit?.texture ?? null;
    (u.reproj!.value as Matrix4).multiplyMatrices(this.pvAvant, this.inv.copy(this.pv).invert()); u.obtur!.value = this.obturateur * Math.min(2, 0.0167 / Math.max(0.004, dt)) * 1.6; u.temps!.value = t % 61; u.halo!.value = e.halo; u.expo!.value = e.exposition; u.contraste!.value = e.contraste; u.satur!.value = e.saturation; (u.ombres!.value as Vector3).set(...e.ombres); (u.lumieres!.value as Vector3).set(...e.lumieres); u.vignette!.value = e.vignette; u.grain!.value = e.grain; u.choc!.value = this.choc; u.voileA!.value = this.voileA; (u.taille!.value as Vector2).copy(this.ecran.value);
    this.tire(this.fin, null); this.pvAvant.copy(this.pv); this.premier = false;
  }
  private vitesses(s: Scene) {
    const g = this.gl, u = this.vm.uniforms; u.pv!.value = this.pv; u.pvAvant!.value = this.pvAvant; g.setRenderTarget(this.vit); g.setClearColor(0, 0); g.clear();
    const seul = this.solo, vus: Object3D[] = []; s.traverseVisible((o: Object3D) => { if ((o as Mesh).isMesh && o.layers.isEnabled(MOBILE)) vus.push(o); });
    g.autoClear = false; for (const o of vus) { const a = this.mobiles.get(o) ?? o.matrixWorld.clone(); (u.avant!.value as Matrix4).copy(a); this.vm.uniformsNeedUpdate = true; seul.geometry = (o as Mesh).geometry; seul.matrixWorld.copy(o.matrixWorld); g.render(this.seule, this.cam); this.mobiles.set(o, a.copy(o.matrixWorld)); } g.autoClear = true;
  }
  private seule = new Scene(); private solo = (() => { const m = new Mesh(new PlaneGeometry(1, 1)); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; this.seule.matrixWorldAutoUpdate = false; this.seule.add(m); return m; })();
  private halo() {
    const u = this.reduit.uniforms, m = this.monte.uniforms; let src = this.img; this.bas.forEach((b, i) => { u.t!.value = src.texture; (u.px!.value as Vector2).set(1 / src.width, 1 / src.height); u.seuil!.value = i === 0 ? 1.05 : 0; this.tire(this.reduit, b); src = b; });
    for (let i = this.haut.length - 1; i >= 0; i--) { const d = i === this.haut.length - 1 ? this.bas[i + 1]! : this.haut[i + 1]!; m.t!.value = this.bas[i]!.texture; m.bas!.value = d.texture; (m.px!.value as Vector2).set(1 / d.width, 1 / d.height); m.k!.value = 0.85; this.tire(this.monte, this.haut[i]!); }
  }
  /** Prépare les nuanceurs avant la première image : pas d'accroc au premier tir. */
  async prepare(s: Scene, c: PerspectiveCamera) { await this.gl.compileAsync(s, c); }
  detruit() { this.jette(); for (const m of [this.reduit, this.monte, this.fin, this.vm]) m.dispose(); this.q.geometry.dispose(); this.gl.dispose(); this.gl.forceContextLoss(); }
}
