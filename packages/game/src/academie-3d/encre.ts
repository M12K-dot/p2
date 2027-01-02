import { Color, Vector2, Vector4, type MeshStandardMaterial } from "three";
import { matiere, type Commun } from "../trois-d/matiere";

/** Ce qu'une scène règle sur la peau d'un fléau. */
export type Encre = { mat: MeshStandardMaterial; /** Couleur des courbes : celle de sa nature, une fois connue. */ ligne: Color; /** Force des courbes : elle suit ce qu'il lui reste. */ vif: { value: number }; /** 0 entier, 1 dissous. */ dissous: { value: number }; /** Gonfle et ondule. */ souffle: { value: number }; /** Onde d'un choc : lieu dans le monde, et avancée de 0 à 1. */ frappe: { value: Vector4 }; /** Couleur de cette onde. */ teinte: Color; coeur: { value: Vector2 } };
/**
 * La peau des fléaux : une laque sombre où courent des courbes de niveau, comme une empreinte de pouce. Les courbes sont
 * calculées au pixel, elles montent lentement, se creusent dans la matière, et s'allument quand un sceau frappe.
 */
export function encre(c: Commun, fin: boolean, temps: { value: number }): Encre {
  const mat = matiere(c, { fin }), base = mat.onBeforeCompile.bind(mat), e: Encre = { mat, ligne: new Color(0xd6468f), vif: { value: 1 }, dissous: { value: 0 }, souffle: { value: 0.014 }, frappe: { value: new Vector4(0, 0, 0, 1) }, teinte: new Color(1, 1, 1), coeur: { value: new Vector2(0, 0) } };
  mat.onBeforeCompile = (s) => {
    base(s); Object.assign(s.uniforms, { eLig: { value: e.ligne }, eVif: e.vif, eDis: e.dissous, eSou: e.souffle, eFra: e.frappe, eTei: { value: e.teinte }, eCoe: e.coeur, eT: temps });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float eSou;uniform float eT;").replace("vLn=normal;", "vLn=normal;\ntransformed+=normal*eSou*(sin(position.y*2.7-eT*1.7+position.x*1.4)+.6*sin(position.x*5.1+eT*1.1+position.z*3.));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 eLig;uniform vec3 eTei;uniform float eVif;uniform float eDis;uniform vec4 eFra;uniform vec2 eCoe;uniform float eT;")
      .replace("diffuseColor.rgb=base;", `float eM=step(dot(base,vec3(1.)),.16);vec2 eX=vLoc.xy-eCoe;
float eD=length(eX*vec2(1.,.92))+.085*sin(eX.x*3.3+sin(eX.y*2.6)*1.4)+.06*sin(eX.y*5.2+vLoc.z*3.1)+.03*sin(vLoc.z*9.+eX.x*7.);
float eP=eD*5.6-eT*.1,eF=fwidth(eP)+1e-4,eQ=abs(fract(eP)-.5),eL=(1.-smoothstep(.022,.022+eF*1.2,eQ))*min(1.,.3/eF),eH=exp(-eQ*eQ*120.)*min(1.,.4/eF);
vec3 eW=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz;float eO=exp(-pow((distance(eW,eFra.xyz)-eFra.w*3.4)*3.4,2.))*pow(max(0.,1.-eFra.w),1.4);
float eN=.5+.25*sin(vLoc.x*8.+sin(vLoc.y*6.+eT*.4)*1.7)+.25*sin(vLoc.y*9.+sin(vLoc.z*8.)*1.5+vLoc.x*3.);eN=mix(eN,clamp(.5-vLoc.y*.22,0.,1.),.45);if(eN<eDis*1.08-.04)discard;float eB=eDis>.001?exp(-pow((eN-eDis*1.08+.04)*24.,2.)):0.;
hB-=eH*.55*eM;base+=eLig*eH*.05*eM;diffuseColor.rgb=base;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>").replace("totalEmissiveRadiance+=", "totalEmissiveRadiance+=(eLig*(eL*1.25+eH*.13)*eVif+eTei*eO*(.35+eL*5.+eH*1.6))*eM+mix(eLig,vec3(1.,.95,.8),.25)*eB*2.4;totalEmissiveRadiance+=");
  };
  const cle = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => `${cle}-encre`; return e;
}
