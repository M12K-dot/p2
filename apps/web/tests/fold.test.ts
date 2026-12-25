/** Volet replié : un lien vers un jeu placé dedans l'ouvre et descend jusqu'à lui ; les autres volets ne bougent pas. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement as h } from "react";
import type { Root } from "react-dom/client";
import { MiniNode, dispatch, installDom } from "./mini-dom";

const { doc, body } = installDom();
const loc = { hash: "", protocol: "http:" };
const win = (globalThis as unknown as { window: Record<string, unknown> & { fire(e: object, c: boolean): void } }).window;
Object.assign(globalThis, { location: loc }); win.location = loc;
Object.assign(doc, { getElementById: (id: string) => body.all((n) => n.getAttribute("id") === id)[0] ?? null });
const { createRoot } = await import("react-dom/client"), { Fold } = await import("../src/components/ui/fold");

let root: Root | null = null, box: MiniNode, seen: string[];
/** `open` d'un volet : la propriété posée par le composant, sinon l'attribut du rendu. */
const opened = () => box.all((n) => n.localName === "details").map((d) => (typeof d.open === "boolean" ? d.open : d.hasAttribute("open")));
function mount(hash: string) {
  if (root) act(() => root!.unmount());
  body.textContent = ""; loc.hash = hash; box = doc.createElement("div"); body.appendChild(box);
  root = createRoot(box as unknown as HTMLElement);
  act(() => root!.render(h("div", null, h(Fold, { title: "A", open: true, children: h("a", { href: "#jeu-b" }, "vers b") }), h(Fold, { title: "B", children: h("p", { id: "jeu-b" }, "b") }), h(Fold, { title: "C", children: h("p", { id: "jeu-c" }, "c") }))));
}
describe("Fold", () => {
  beforeEach(() => { seen = []; MiniNode.prototype.scrollIntoView = function (this: MiniNode) { seen.push(this.getAttribute("id") ?? ""); }; });
  it("sans repère : seul le volet prévu est ouvert", () => { mount(""); expect(opened()).toEqual([true, false, false]); expect(seen).toEqual([]); });
  it("retour d'une partie, avec le repère du jeu : son volet s'ouvre et la page descend au jeu", () => { mount("#jeu-c"); expect(opened()).toEqual([true, false, true]); expect(seen).toEqual(["jeu-c"]); });
  it("repère inconnu ou d'un autre endroit de la page : rien ne bouge", () => { mount("#ailleurs"); expect(opened()).toEqual([true, false, false]); expect(seen).toEqual([]); });
  it("un lien touché dans la page ouvre le volet visé, même deux fois de suite", async () => {
    vi.useFakeTimers(); mount("");
    const link = box.all((n) => n.localName === "a")[0]!; Object.assign(link, { closest: () => link });
    for (let k = 1; k <= 2; k++) { loc.hash = "#jeu-b"; act(() => { dispatch(link, "click"); vi.runAllTimers(); }); expect(opened()).toEqual([true, true, false]); expect(seen.length).toBe(k); }
    vi.useRealTimers();
  });
});
