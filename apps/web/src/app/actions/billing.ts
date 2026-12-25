"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { RoleCode } from "@p2/db";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError, type Actor } from "@/server/authz";
import { system } from "@/server/db";
import * as billing from "@/server/billing/service";
import * as grants from "@/server/billing/grants";
import type { ActionState } from "@/components/forms/action-form";

const db = () => system("paiements : droits vérifiés par le service appelé");
const str = (f: FormData, k: string) => String(f.get(k) ?? "");
const opt = (f: FormData, k: string) => { const v = str(f, k).trim(); return v ? v : undefined; };

function fail(e: unknown): ActionState {
  if (e instanceof billing.BillingError) return { error: e.message };
  if (e instanceof ForbiddenError) return { error: "Action non autorisée." };
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? "Données invalides." };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite." };
}

async function actor(roles: RoleCode[]): Promise<Actor> {
  const s = await requireUser({ roles });
  return { id: s.user.id, roles: s.user.roles };
}

async function run(roles: RoleCode[], fn: (a: Actor) => Promise<ActionState>, paths: string[] = []): Promise<ActionState> {
  const a = await actor(roles);
  try {
    const r = await fn(a);
    for (const p of paths) revalidatePath(p);
    return r;
  } catch (e) { return fail(e); }
}

/** Commande d'un parent ou d'un établissement ; mène à la page de suivi du paiement. */
export async function checkoutAction(_: ActionState, f: FormData): Promise<ActionState> {
  const a = await actor(["PARENT", "SCHOOL_ADMIN"]);
  let id: string;
  try {
    const p = await billing.startCheckout(db(), a, {
      planId: str(f, "planId"),
      method: str(f, "method"),
      phone: opt(f, "phone"),
      network: opt(f, "network"),
      consent: f.get("consent") === "on",
      promoCode: opt(f, "promoCode"),
      idempotencyKey: str(f, "idempotencyKey"),
      studentIds: f.getAll("studentIds").map(String),
      schoolId: opt(f, "schoolId"),
    });
    id = p.id;
  } catch (e) { return fail(e); }
  redirect(`/paiement/${id}`);
}

export async function otpAction(_: ActionState, f: FormData): Promise<ActionState> {
  const a = await actor(["PARENT", "SCHOOL_ADMIN"]);
  const id = str(f, "paymentId");
  try {
    const p = await billing.confirmOtp(db(), a, id, str(f, "otp"));
    revalidatePath(`/paiement/${id}`);
    return p.status === "SUCCEEDED" ? { ok: "Paiement confirmé. Merci !" } : { ok: "Code transmis. Validez le paiement sur votre téléphone si on vous le demande, puis actualisez." };
  } catch (e) { return fail(e); }
}

export async function refreshPaymentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const a = await actor(["PARENT", "SCHOOL_ADMIN", "ADMIN"]);
  const id = str(f, "paymentId");
  try {
    await billing.paymentView(db(), a, id); // contrôle : paiement du demandeur
    const p = await billing.refreshPayment(db(), id);
    revalidatePath(`/paiement/${id}`);
    return p.status === "SUCCEEDED" ? { ok: "Paiement confirmé." } : p.status === "PENDING" ? { ok: "Toujours en attente de validation." } : { error: "Ce paiement n'a pas abouti." };
  } catch (e) { return fail(e); }
}

// ── Administration ──
export async function adminConfirmManualAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await billing.adminConfirmManual(db(), a, str(f, "paymentId"), { amount: str(f, "amount"), note: str(f, "note") });
    return { ok: "Encaissement validé, abonnement activé." };
  }, ["/admin/commercial"]);
}
export async function adminCancelPaymentAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await billing.adminCancelPayment(db(), a, str(f, "paymentId"));
    return { ok: "Paiement annulé." };
  }, ["/admin/commercial"]);
}
export async function adminUpdatePlanAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await billing.updatePlan(db(), a, str(f, "planId"), { name: str(f, "name"), priceAmount: str(f, "priceAmount"), isActive: f.get("isActive") === "on", maxStudents: str(f, "maxStudents"),
      ...(f.has("offer") ? { benefits: f.getAll("benefits").map(String), daily: str(f, "daily") } : {}) });
    return { ok: "Formule enregistrée. Le nouveau prix vaut pour les prochains paiements." };
  }, ["/admin/commercial"]);
}
export async function adminCreatePromotionAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    const p = await billing.createPromotion(db(), a, {
      code: str(f, "code"), planId: str(f, "planId"), percentOff: str(f, "percentOff"), amountOff: str(f, "amountOff"),
      endsAt: str(f, "endsAt"), maxRedemptions: str(f, "maxRedemptions"),
    });
    return { ok: `Code ${p.code} créé.` };
  }, ["/admin/commercial"]);
}
export async function adminTogglePromotionAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    const on = str(f, "active") === "true";
    await billing.setPromotionActive(db(), a, str(f, "promotionId"), on);
    return { ok: on ? "Code réactivé." : "Code désactivé." };
  }, ["/admin/commercial"]);
}
export async function adminBillingSettingsAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await billing.updateBillingSettings(db(), a, { freeDaily: str(f, "freeDaily"), manualInstructions: str(f, "manualInstructions"), benefits: f.getAll("benefits").map(String) });
    return { ok: "Réglages enregistrés." };
  }, ["/admin/commercial"]);
}

// ── Abonnements offerts ──
const accountPaths = (f: FormData) => [`/admin/utilisateurs/${str(f, "userId")}`, "/admin/commercial"];
export async function giveAccessAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await grants.giveAccess(db(), a, { userId: str(f, "userId"), target: str(f, "target"), planId: str(f, "planId"), until: str(f, "until") });
    return { ok: "Abonnement offert. Il est actif tout de suite." };
  }, accountPaths(f));
}
export async function changeAccessEndAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await grants.changeAccessEnd(db(), a, str(f, "grantId"), str(f, "until"));
    return { ok: "Date de fin changée." };
  }, accountPaths(f));
}
export async function revokeAccessAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["ADMIN"], async (a) => {
    await grants.revokeAccess(db(), a, str(f, "grantId"));
    return { ok: "Abonnement retiré." };
  }, accountPaths(f));
}
