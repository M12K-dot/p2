/**
 * Un DOM minuscule, juste assez pour faire vivre un composant React et lui
 * envoyer des événements (doigt, clavier, clic) sans navigateur ni paquet de
 * plus. Il ne met rien en page : chaque SVG fait la largeur demandée à l'écran,
 * et sa hauteur suit son viewBox.
 */
type Listener = { type: string; fn: (e: MiniEvent) => void; capture: boolean };
export type MiniEvent = { type: string; bubbles: boolean; target: MiniNode; currentTarget: MiniNode | null; defaultPrevented: boolean; stopped: boolean; [k: string]: unknown };

class Target {
  private ls: Listener[] = [];
  addEventListener(type: string, fn: Listener["fn"], o?: boolean | { capture?: boolean }) { this.ls.push({ type, fn, capture: typeof o === "object" ? !!o?.capture : !!o }); }
  removeEventListener(type: string, fn: Listener["fn"]) { this.ls = this.ls.filter((l) => l.type !== type || l.fn !== fn); }
  fire(e: MiniEvent, capture: boolean) { for (const l of [...this.ls]) if (l.type === e.type && l.capture === capture) l.fn.call(this as never, e); }
}
export class MiniNode extends Target {
  parentNode: MiniNode | null = null; childNodes: MiniNode[] = []; attrs = new Map<string, string>(); style: Record<string, unknown> & { setProperty: (k: string, v: string) => void };
  data = ""; ownerDocument!: MiniNode; captured: number | null = null; [k: string]: unknown;
  constructor(public nodeType: number, public nodeName: string, public namespaceURI: string, doc: MiniNode | null) {
    super(); this.ownerDocument = doc as MiniNode;
    const s: Record<string, unknown> = {}; this.style = Object.assign(s, { setProperty: (k: string, v: string) => { s[k] = v; } }) as never;
  }
  get tagName() { return this.nodeName; } get localName() { return this.nodeName.toLowerCase(); }
  get firstChild(): MiniNode | null { return this.childNodes[0] ?? null; } get lastChild(): MiniNode | null { return this.childNodes.at(-1) ?? null; }
  get nextSibling(): MiniNode | null { const s = this.parentNode?.childNodes; return s ? s[s.indexOf(this) + 1] ?? null : null; }
  get previousSibling(): MiniNode | null { const s = this.parentNode?.childNodes; return s ? s[s.indexOf(this) - 1] ?? null : null; }
  get parentElement(): MiniNode | null { return this.parentNode; }
  get nodeValue() { return this.nodeType === 3 ? this.data : null; } set nodeValue(v: string | null) { this.data = v ?? ""; }
  get textContent(): string { return this.nodeType === 3 ? this.data : this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v: string) { if (this.nodeType === 3) { this.data = v; return; } this.childNodes.forEach((c) => { c.parentNode = null; }); this.childNodes = []; if (v) this.appendChild(this.ownerDocument.createTextNode(v)); }
  appendChild(n: MiniNode) { return this.insertBefore(n, null); }
  insertBefore(n: MiniNode, ref: MiniNode | null) { n.parentNode?.removeChild(n); const i = ref ? this.childNodes.indexOf(ref) : this.childNodes.length; this.childNodes.splice(i, 0, n); n.parentNode = this; return n; }
  removeChild(n: MiniNode) { this.childNodes = this.childNodes.filter((c) => c !== n); n.parentNode = null; return n; }
  setAttribute(k: string, v: string) { this.attrs.set(k, String(v)); } setAttributeNS(_: string, k: string, v: string) { this.setAttribute(k, v); }
  getAttribute(k: string) { return this.attrs.get(k) ?? null; } removeAttribute(k: string) { this.attrs.delete(k); } hasAttribute(k: string) { return this.attrs.has(k); }
  contains(n: MiniNode | null): boolean { for (let x = n; x; x = x.parentNode) if (x === this) return true; return false; }
  createElement(tag: string) { return new MiniNode(1, tag.toUpperCase(), "http://www.w3.org/1999/xhtml", this); }
  createElementNS(ns: string, tag: string) { return new MiniNode(1, tag, ns, this); }
  createTextNode(t: string) { const n = new MiniNode(3, "#text", "", this); n.data = String(t); return n; }
  createComment(t: string) { const n = new MiniNode(8, "#comment", "", this); n.data = String(t); return n; }
  setPointerCapture(id: number) { this.captured = id; } focus() { /* rien à montrer */ } scrollIntoView() { /* rien à faire défiler */ }
  /** Tous les descendants qui conviennent, dans l'ordre du document. */
  all(ok: (n: MiniNode) => boolean): MiniNode[] { return this.childNodes.flatMap((c) => [...(c.nodeType === 1 && ok(c) ? [c] : []), ...c.all(ok)]); }
  getBoundingClientRect() {
    const vb = (this.getAttribute("viewBox") ?? "0 0 1 1").split(" ").map(Number), w = SCREEN.width;
    return { left: 0, top: 0, width: w, height: (w * vb[3]!) / vb[2]!, right: w, bottom: (w * vb[3]!) / vb[2]! };
  }
}
/** Largeur d'un plateau à l'écran, en pixels : 296 sur un téléphone de 360. */
export const SCREEN = { width: 296 };

export function installDom() {
  const doc = new MiniNode(9, "#document", "", null); doc.ownerDocument = doc;
  const html = doc.createElement("html"), body = doc.createElement("body"); doc.appendChild(html); html.appendChild(body);
  Object.assign(doc, { documentElement: html, body, activeElement: body });
  const win = new Target() as Target & Record<string, unknown>;
  Object.assign(win, { document: doc, HTMLIFrameElement: class {}, getSelection: () => null, matchMedia: () => ({ matches: true }), navigator: {}, location: { protocol: "http:" } });
  Object.assign(doc, { defaultView: win });
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = win; g.document = doc; g.HTMLIFrameElement = win.HTMLIFrameElement; g.IS_REACT_ACT_ENVIRONMENT = true;
  g.requestAnimationFrame = (f: (t: number) => void) => setTimeout(() => f(Date.now()), 0); g.cancelAnimationFrame = clearTimeout;
  return { doc, body };
}

/** Envoie un événement comme le navigateur : descente, puis remontée. */
export function dispatch(target: MiniNode, type: string, props: Record<string, unknown> = {}): MiniEvent {
  const e: MiniEvent = {
    type, bubbles: true, cancelable: true, target, currentTarget: null, defaultPrevented: false, stopped: false, timeStamp: Date.now(), pointerId: 1, pointerType: "touch", button: 0, buttons: 1, ...props,
    preventDefault() { e.defaultPrevented = true; }, stopPropagation() { e.stopped = true; }, composedPath: () => path,
  };
  const path: MiniNode[] = []; for (let n: MiniNode | null = target; n; n = n.parentNode) path.push(n);
  (globalThis as unknown as { window: Record<string, unknown> }).window.event = e;
  for (const n of [...path].reverse()) { e.currentTarget = n; n.fire(e, true); }
  for (const n of path) { if (e.stopped) break; e.currentTarget = n; n.fire(e, false); }
  return e;
}
