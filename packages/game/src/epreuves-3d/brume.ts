import { BackSide, Color, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3, type Material, type Texture, type WebGLRenderTarget, type WebGLRenderer } from "three";
import { peint } from "../trois-d/matiere";

/** D'où vient la lumière de l'aube. `ASTRE` est le disque qu'on voit, plus bas que la lampe : l'ombre reste lisible, le soleil rase. */
export const ASTRE = new Vector3(-0.15, 0.165, -0.975).normalize(), LUMIERE = new Vector3(-0.4, 0.56, -0.74).normalize();

/**
 * La brume de l'univers : une nappe qui s'épaissit vers le bas, bleue à l'ombre, dorée face au soleil. Elle se calcule
 * dans chaque matière (`pose`), sans passe de plus : c'est elle qui donne les plans, du pilier sous le pied au mont du fond.
 */
export class Brume {
  readonly u = { bAstre: { value: ASTRE }, bFroid: { value: new Color(0.36, 0.54, 0.57) }, bChaud: { value: new Color(1.02, 0.66, 0.38) }, /** Hauteur où la nappe commence. */ bBase: { value: -1.1 }, /** Densité à cette hauteur. */ bDens: { value: 0.075 }, /** Vitesse à laquelle elle s'amincit en montant. */ bPente: { value: 0.62 }, /** Voile égal partout. */ bFond: { value: 0.006 }, /** Rien ne se voile avant la première distance ; tout compte après la seconde. */ bPres: { value: new Vector2(8, 21) } };
  static readonly GLSL = /* glsl */ `uniform vec3 bAstre;uniform vec3 bFroid;uniform vec3 bChaud;uniform float bBase;uniform float bDens;uniform float bPente;uniform float bFond;uniform vec2 bPres;
vec3 bTeinte(vec3 d){float s=max(0.,dot(d,bAstre));return mix(bFroid,bChaud,.16*s+.5*pow(s,5.)+.34*pow(s,28.));}
float bPart(vec3 o,vec3 p){vec3 v=p-o;float L=length(v),x=v.y*bPente,a=exp(-clamp((o.y-bBase)*bPente,-3.,20.));float q=bDens*L*a*(abs(x)<.02?1.-x*.5:(1.-exp(-clamp(x,-9.,20.)))/x)+bFond*L;return 1.-exp(-max(0.,q)*smoothstep(bPres.x,bPres.y,L));}`;
  /** Ajoute la brume, la roche et la mousse à une matière. */
  pose<M extends Material>(m: M): M {
    const avant = m.onBeforeCompile, cle = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s) => {
      avant?.call(m, s); Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBr;").replace("#include <project_vertex>", "#include <project_vertex>\nvec4 bw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nbw=instanceMatrix*bw;\n#endif\nvBr=(modelMatrix*bw).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBr;${Brume.GLSL}`)
        .replace("// la crasse se loge dans les creux", /* glsl */ `if(mo==20){
#ifdef FIN
vec4 ra=tri(vLoc*.42,pw),rb=tri(vLoc*1.9+.2,pw);float st=.5+.5*sin(vLoc.y*9.+ra.g*9.+vLoc.x*.7);base*=mix(.62,1.28,ra.g)*mix(.8,1.12,rb.g)*mix(.84,1.06,st);float li=smoothstep(.62,.78,tri(vLoc*.9+.6,pw).g);base=mix(base,vec3(.36,.37,.2)*(.7+.5*rb.g),li*.5);rough=.82+.18*rb.g-.12*li;hB=ra.g*1.5+rb.g*.8+st*.35;
#endif
}else if(mo==21){
#ifdef FIN
vec4 ma=tri(vLoc*.8,pw),mb=tri(vLoc*5.,pw),mc=tri(vLoc*13.,pw);base*=mix(.5,1.45,ma.g)*mix(.66,1.25,mb.g);base=mix(base,base*vec3(1.5,1.25,.6),smoothstep(.55,.8,ma.g)*.6);rough=.95;hB=mb.g*1.7+mc.g*.9;
#endif
}
base*=1.;
// la crasse se loge dans les creux`)
        .replace("#include <opaque_fragment>", `{vec3 bd=vBr-cameraPosition;float bq=bPart(cameraPosition,vBr);outgoingLight=mix(outgoingLight,bTeinte(normalize(bd)),bq);}\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `${cle()}-brume`; return m;
  }
}

/** Le ciel : lavis d'encre, cinq plans de monts noyés, peints une fois. Le tour complet ; les trente derniers degrés se fondent dans les premiers. */
const CIEL = /* glsl */ `float crete(float x,float g,float f){float s=0.,a=.5;for(int i=0;i<6;i++){float n=vn(vec2(x*f+g*17.,g*3.1),4096.);s+=a*(i<3?1.-abs(n*2.-1.):n);f*=2.03;a*=.5;}return s;}
vec3 col(float az,float el){vec2 so=vec2(-8.7,9.5);float ds=length((vec2(az,el)-so)*vec2(.8,1.));
  vec3 haut=vec3(.46,.55,.68),mi=vec3(.93,.74,.66),bas=vec3(1.,.84,.66);vec3 c=mix(bas,mi,smoothstep(0.,9.,el));c=mix(c,haut,smoothstep(5.,34.,el));c=mix(c,vec3(1.,.87,.62),exp(-ds*ds/150.)*.85);c=mix(c,vec3(.66,.72,.78),smoothstep(28.,75.,abs(az-so.x))*.6);
  // nuages étirés, posés au lavis
  float n=fbm(vec2(az*.035+3.,el*.19),64.),m=fbm(vec2(az*.11+9.,el*.6),64.);float nu=smoothstep(.5,.72,n*.75+m*.28)*smoothstep(4.,13.,el);c=mix(c,mix(vec3(1.,.93,.8),vec3(.87,.63,.55),smoothstep(.4,.7,m)),nu*.62);
  // monts : le plus loin d'abord, chacun se perd dans la brume à son pied
  for(int i=0;i<5;i++){float k=float(i),h=mix(9.5,2.2,k/4.)*(.4+.9*crete(az,k+1.,mix(.03,.07,k/4.)))-mix(.5,2.,k/4.);h*=1.-.42*exp(-pow((az+2.)/11.,2.))*step(1.,k);float d=h-el;float w=smoothstep(0.,.16,d);
    vec3 en=mix(vec3(.72,.76,.74),vec3(.16,.34,.36),k/4.);en=mix(en,vec3(1.,.8,.56),exp(-ds*ds/260.)*(.62-.1*k));en*=.94+.1*fbm(vec2(az*.3,el*.3+k*5.),64.);float fo=smoothstep(h*.75+1.,-3.,el);en=mix(en,mix(vec3(.84,.87,.82),vec3(1.,.87,.66),exp(-ds*ds/300.)),clamp(fo*.95,0.,1.));c=mix(c,en,w*(.9-.06*(4.-k)));}
  return c*(.975+.05*vn(vec2(az*6.,el*9.),4096.));}
void main(){float az=(vUv.x-.5)*360.,el=vUv.y*46.-6.;vec3 c=col(az,el);float k=smoothstep(150.,180.,az);if(k>0.)c=mix(c,col(az-360.,el),k);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
export class Ciel {
  readonly mesh: Mesh; private t: WebGLRenderTarget; readonly u: Record<string, { value: unknown }>;
  constructor(gl: WebGLRenderer, petit: boolean, b: Brume) {
    this.t = peint(gl, petit ? 2048 : 4096, 512, CIEL, { repete: false });
    this.u = { t: { value: this.t.texture as Texture }, astre: b.u.bAstre, /** 1 : aube ; 0 : la brume a tout pris. */ jour: { value: 1 }, /** 0 : aube ; 1 : pleine nuit, lune et étoiles. */ nuit: { value: 0 }, teinte: { value: new Color(1, 1, 1) }, voile: { value: b.u.bFroid.value } };
    this.mesh = new Mesh(new SphereGeometry(52, 40, 24), new ShaderMaterial({ uniforms: this.u, side: BackSide, depthWrite: false, toneMapped: false,
      vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}",
      fragmentShader: `varying vec3 d;uniform sampler2D t;uniform vec3 astre;uniform float jour;uniform float nuit;uniform vec3 teinte;uniform vec3 voile;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){vec3 v=normalize(d);float az=degrees(atan(v.x,-v.z)),el=degrees(asin(clamp(v.y,-1.,1.)));float x=az/360.+.5;vec3 c=pow(textureLod(t,vec2(clamp(x,.0003,.9997),clamp((el+6.)/46.,.002,.998)),0.).rgb,vec3(2.2))*1.25;float s=dot(v,astre);c+=(1.-nuit)*vec3(1.,.72,.38)*(pow(max(0.,s),900.)*.5+pow(max(0.,s),60.)*.1);float g=dot(c,vec3(.3,.5,.2));c=mix(c*teinte,vec3(.035,.07,.17)+g*vec3(.1,.17,.34),nuit);vec2 ce=floor(vec2(az,el)*2.2),cf=fract(vec2(az,el)*2.2)-.5;float et=hh(ce);c+=nuit*step(.93,et)*smoothstep(.22,.02,length(cf+vec2(et-.96,.1)*3.))*smoothstep(6.,16.,el)*vec3(.8,.9,1.)*(et-.9)*12.;c=mix(c,mix(vec3(5.2,3.6,2.),vec3(1.9,2.1,2.5),nuit),smoothstep(mix(.99935,.9986,nuit),mix(.99952,.9989,nuit),s));c=mix(voile,c,jour);gl_FragColor=vec4(c,1.);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  detruit() { this.t.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
/** La mer de brume : deux nappes qui glissent l'une sur l'autre. Elles lisent le grain commun, déjà en mémoire. */
export class Mer {
  readonly l: Mesh[] = []; readonly monte = { value: 0 };
  constructor(detail: { value: Texture | null }, b: Brume, temps: { value: number }, hauts: readonly number[]) {
    const g = new PlaneGeometry(90, 90); g.rotateX(-Math.PI / 2);
    hauts.forEach((y, i) => {
      const m = new Mesh(g, new ShaderMaterial({ uniforms: { ...b.u, uDetail: detail, temps, k: { value: i }, monte: this.monte }, transparent: true, depthWrite: false, toneMapped: false,
        vertexShader: "varying vec3 w;uniform float monte;void main(){vec4 p=modelMatrix*vec4(position,1.);p.y+=monte;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
        fragmentShader: `varying vec3 w;uniform sampler2D uDetail;uniform float temps;uniform float k;uniform float monte;${Brume.GLSL}
void main(){vec2 p=w.xz*.045;float a=texture2D(uDetail,p+vec2(temps*.0055,temps*.003)*(1.+k*.6)).g,c=texture2D(uDetail,p*2.7-vec2(temps*.009,-temps*.004)+a*.16).g,f=texture2D(uDetail,p*.43+k*.37).g;float n=a*.55+c*.3+f*.45;
vec3 v=w-cameraPosition;float L=length(v);vec3 d=v/L;float al=smoothstep(.5-.1*k,.86-.1*k,n)*(.72+.2*k)*smoothstep(.6,3.2,L)*mix(1.,.55,smoothstep(20.,44.,L));
vec3 q=bTeinte(d);float rel=(c-.5)*.5+(a-.5)*.35;q*=1.02+rel;q+=vec3(.5,.3,.12)*pow(max(0.,dot(d,bAstre)),6.)*smoothstep(.5,.75,n)*.8;q=mix(q,bTeinte(d),smoothstep(14.,40.,L));gl_FragColor=vec4(q,clamp(al+monte*.25,0.,1.));}` }));
      m.position.y = y; m.frustumCulled = false; m.renderOrder = 2 + i; this.l.push(m);
    });
  }
  detruit() { this.l[0]?.geometry.dispose(); for (const m of this.l) m.material.dispose(); }
}
