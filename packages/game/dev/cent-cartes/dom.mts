/**
 * De quoi faire tourner Phaser (rendu Canvas) dans Node, pour regarder une scène sans navigateur.
 * Emploie le module @napi-rs/canvas de la machine s'il s'y trouve ; il ne fait pas partie de P2.
 */
import { createRequire, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
const from = process.env.CANVAS_MODULES ?? "/opt/node-tools/", { createCanvas, GlobalFonts, loadImage } = createRequire(from)("@napi-rs/canvas");
// les cartes s'écrivent avec la police du site
for (const q of ["latin", "latin-ext"]) GlobalFonts.registerFromPath(createRequire(import.meta.url).resolve(`@fontsource/andika/files/andika-${q}-700-normal.woff`), q === "latin" ? "Andika" : "AndikaExt");
// la version ESM, la seule qui se charge hors d'un empaqueteur
const esm = pathToFileURL(createRequire(import.meta.url).resolve("phaser/dist/phaser.esm.js")).href;
registerHooks({ resolve: (s, c, next) => (s === "phaser" ? { url: esm, shortCircuit: true, format: "module" } : next(s, c)) });
const noop = () => {}, listeners = { addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true };
const unwrap = (x: any) => x?.real ?? x;
function element(tag: string): any {
  if (tag !== "canvas") return { style: {}, ...listeners, appendChild: noop, removeChild: noop, setAttribute: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), childNodes: [], canPlayType: () => "" };
  const real = createCanvas(300, 150); let ctx: any = null;
  const el: any = { real, style: {}, ...listeners, setAttribute: noop, parentNode: null, nodeName: "CANVAS", tagName: "CANVAS", getBoundingClientRect: () => ({ left: 0, top: 0, width: real.width, height: real.height, right: real.width, bottom: real.height }) };
  Object.defineProperties(el, { width: { get: () => real.width, set: (v) => { real.width = Math.max(1, v); } }, height: { get: () => real.height, set: (v) => { real.height = Math.max(1, v); } } });
  el.getContext = (kind: string) => { if (kind !== "2d") return null; if (!ctx) { const c = real.getContext("2d"); ctx = new Proxy(c, { get: (t, k) => { if (k === "canvas") return el; if (k === "drawImage") return (i: any, ...a: any[]) => c.drawImage(unwrap(i), ...a); if (k === "createPattern") return (i: any, r: any) => c.createPattern(unwrap(i), r); const v = (t as any)[k]; return typeof v === "function" ? v.bind(c) : v; }, set: (_t, k, v) => { (c as any)[k] = k === "font" ? String(v).replace(/^(\d{3}) /, (_, w) => `${Math.round(w / 100) * 100} `) : v; return true; } }); } return ctx; };
  el.toDataURL = () => real.toDataURL(); return el;
}
class Img { real: any = createCanvas(32, 32); width = 32; height = 32; onload: any; onerror: any; #src = ""; complete = true; set src(v: string) { this.#src = v; const m = /width%3D%22([\d.]+)%22%20height%3D%22([\d.]+)%22/.exec(v); if (m) { this.width = Math.round(+m[1]!); this.height = Math.round(+m[2]!); } else setTimeout(() => this.onload?.(), 0); } get src() { return this.#src; }
  async decode() { const s = decodeURIComponent(this.#src.slice(this.#src.indexOf(",") + 1)); this.real = await loadImage(await sharp(Buffer.from(s), { density: 288 }).png().toBuffer()); } }
const doc: any = { ...listeners, createElement: element, createElementNS: (_: string, t: string) => element(t), body: element("body"), documentElement: { style: {}, ...listeners, ontouchstart: null }, readyState: "complete", hidden: false, fonts: { ready: Promise.resolve() }, getElementById: () => null, querySelector: () => null, hasFocus: () => true, defaultView: null };
const g: any = globalThis; g.window = g; g.self = g; g.document = doc; g.Image = Img; g.HTMLElement = class {}; g.HTMLCanvasElement = class {}; g.HTMLVideoElement = class {}; g.CanvasRenderingContext2D = class {}; g.HTMLImageElement = Img; g.innerWidth = 1280; g.innerHeight = 800; g.devicePixelRatio = 1; g.screen = { width: 1280, height: 800, orientation: { type: "landscape-primary" } }; g.scrollX = g.scrollY = 0;
g.getComputedStyle = () => ({ fontFamily: "Andika, AndikaExt, \"DejaVu Sans\"" }); g.matchMedia ??= () => ({ matches: false, ...listeners }); Object.assign(g, listeners); g.location ??= { href: "http://banc/", hostname: "banc", protocol: "http:", search: "" }; g.focus = noop;
try { Object.defineProperty(g, "navigator", { value: { userAgent: "banc", appVersion: "banc", platform: "linux", maxTouchPoints: 0, getGamepads: () => [] }, configurable: true }); } catch { /* déjà en place */ }
g.requestAnimationFrame = (f: (t: number) => void) => setTimeout(() => f(performance.now()), 16); g.cancelAnimationFrame = clearTimeout;
export const png = (canvas: any): Buffer => canvas.real.toBuffer("image/png");
export const box = (w: number, h: number): any => ({ ...element("div"), nodeType: 1, clientWidth: w, clientHeight: h, appendChild(c: any) { this.canvas = c; c.parentNode = this; return c; }, insertBefore(c: any) { this.canvas = c; return c; } });
