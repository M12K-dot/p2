/** Page ouverte par le lien : le jeton quitte la barre d'adresse aussitôt lu, et ne sert qu'au formulaire. */
import { act, createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { installDom, type MiniNode } from "./mini-dom";

const check = vi.fn();
vi.mock("@/app/actions/password", () => ({ checkResetLinkAction: (t: string) => check(t), forgotPasswordAction: vi.fn(), resetPasswordAction: vi.fn() }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: unknown; href: string }) => createElement("a", { href }, children as never) }));

const { doc, body } = installDom();
const g = globalThis as unknown as { window: Record<string, unknown> & { addEventListener: unknown } };
const { createRoot } = await import("react-dom/client");
const { NewPasswordForm } = await import("@/components/forms/password-forms");

const T = "A".repeat(43);
let urls: string[] = [];
const at = (hash: string) => {
  const location = { protocol: "http:", pathname: "/nouveau-mot-de-passe", hash };
  g.window.location = location;
  g.window.history = { state: null, replaceState: (_s: unknown, _t: string, u: string) => { urls.push(u); location.hash = ""; } };
};
async function open(hash: string) {
  at(hash);
  const box = doc.createElement("div"); body.appendChild(box);
  await act(async () => { createRoot(box as never).render(createElement(NewPasswordForm)); });
  return box;
}
const form = (b: MiniNode) => b.all((n) => n.nodeName === "FORM")[0]!;
const input = (b: MiniNode, name: string) => b.all((n) => n.nodeName === "INPUT" && (n.getAttribute("name") === name || n.name === name))[0]!;
beforeEach(() => { urls = []; check.mockReset(); });

describe("page « Choisis ton mot de passe »", () => {
  it("lien valable : adresse nettoyée avant toute vérification, formulaire ouvert pour le bon compte", async () => {
    check.mockImplementation(async () => { expect(urls).toEqual(["/nouveau-mot-de-passe"]); return { identifier: "awa", first: false }; });
    const b = await open(`#${T}`);
    expect(check).toHaveBeenCalledExactlyOnceWith(T);
    expect(form(b).hasAttribute("hidden")).toBe(false);
    expect(input(b, "token").value ?? input(b, "token").getAttribute("value")).toBe(T);
    expect(b.textContent).toContain("Ton nouveau mot de passe");
  });
  it("lien refusé par le serveur : message, aucun formulaire visible, chemin pour en demander un autre", async () => {
    check.mockResolvedValue({ error: "Ce lien ne marche plus" });
    const b = await open(`#${T}`);
    expect(b.textContent).toContain("Ce lien ne marche plus");
    expect(form(b).hasAttribute("hidden")).toBe(true);
    expect(b.all((n) => n.getAttribute("href") === "/mot-de-passe-oublie")).toHaveLength(1);
  });
  it("page ouverte sans jeton : dit que le lien est incomplet, sans rien demander au serveur", async () => {
    const b = await open("");
    expect(b.textContent).toContain("Ce lien est incomplet");
    expect(check).not.toHaveBeenCalled();
    expect(form(b).hasAttribute("hidden")).toBe(true);
  });
  it("réseau coupé pendant la vérification : on le dit", async () => {
    check.mockRejectedValue(new Error("réseau"));
    expect((await open(`#${T}`)).textContent).toContain("La connexion a échoué");
  });
});
