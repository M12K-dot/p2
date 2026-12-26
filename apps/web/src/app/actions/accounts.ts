"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { RoleCode } from "@p2/db";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError, type Actor } from "@/server/authz";
import { system } from "@/server/db";
import { AuthError } from "@/server/auth/service";
import { AccountError } from "@/server/accounts/codes";
import * as family from "@/server/accounts/family";
import * as classes from "@/server/accounts/classes";
import * as schools from "@/server/accounts/schools";
import * as adminUsers from "@/server/accounts/admin-users";
import type { ActionState } from "@/components/forms/action-form";

const db = () => system("comptes : droits vérifiés par le service appelé");
const actorOf = (s: Awaited<ReturnType<typeof requireUser>>): Actor => ({ id: s.user.id, roles: s.user.roles });
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

function fail(e: unknown): ActionState {
  if (e instanceof AccountError || e instanceof AuthError) return { error: e.message };
  if (e instanceof ForbiddenError) return { error: "Action non autorisée." };
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? "Données invalides." };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite." };
}

async function run(roles: RoleCode[], fn: (a: Actor) => Promise<ActionState>, paths: string[] = []): Promise<ActionState> {
  const s = await requireUser({ roles });
  try {
    const r = await fn(actorOf(s));
    for (const p of paths) revalidatePath(p);
    return r;
  } catch (e) { return fail(e); }
}

const codeOut = (r: { code: string; expiresAt: Date }, note?: string): ActionState => ({ code: { value: r.code, expiresAt: r.expiresAt.toISOString(), note } });

// ── Élève ──
export async function studentParentCodeAction(_: ActionState): Promise<ActionState> {
  return run(["STUDENT"], async (a) => codeOut(await family.createParentCode(db(), a), "Usage unique."), ["/eleve/famille"]);
}
export async function studentJoinClassAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["STUDENT"], async (a) => {
    const r = await classes.joinClass(db(), a, str(f, "code"));
    return { ok: `Bienvenue dans la classe ${r.name} !` };
  }, ["/eleve/classes", "/eleve"]);
}

// ── Parent ──
export async function parentRedeemAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["PARENT"], async (a) => {
    await family.redeemParentCode(db(), a, str(f, "code"));
    return { ok: "Votre enfant est associé à votre compte. Votre accord parental est enregistré." };
  }, ["/parent"]);
}
export async function parentUnlinkAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["PARENT"] });
  try { await family.unlinkChild(db(), actorOf(s), str(f, "studentId")); } catch (e) { return fail(e); }
  revalidatePath("/parent");
  redirect("/parent?retire=1");
}

// ── Enseignant ──
export async function createClassAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["TEACHER"] });
  let id: string;
  try {
    id = (await classes.createClass(db(), actorOf(s), {
      name: str(f, "name"), levelId: str(f, "levelId"), trackId: str(f, "trackId"), schoolId: str(f, "schoolId"), schoolYear: str(f, "schoolYear"),
    })).id;
  } catch (e) { return fail(e); }
  revalidatePath("/enseignant");
  redirect(`/enseignant/classe/${id}`);
}
export async function classCodeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => codeOut(await classes.createClassCode(db(), a, id), "Jusqu'à 80 élèves, de cette classe et de cette série."), [`/enseignant/classe/${id}`]);
}
export async function classCodeRevokeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => { await classes.revokeClassCode(db(), a, id); return { ok: "Code désactivé." }; }, [`/enseignant/classe/${id}`]);
}
export async function removeStudentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => { await classes.removeStudent(db(), a, id, str(f, "studentId")); return { ok: "Élève retiré de la classe." }; }, [`/enseignant/classe/${id}`]);
}
export async function archiveClassAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["TEACHER", "SCHOOL_ADMIN"] });
  try { await classes.archiveClass(db(), actorOf(s), str(f, "classId")); } catch (e) { return fail(e); }
  revalidatePath("/enseignant");
  redirect("/enseignant?archive=1");
}
export async function visibilityAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => { await classes.setLeaderboardVisibility(db(), a, id, str(f, "visibility")); return { ok: "Visibilité du classement enregistrée." }; }, [`/enseignant/classe/${id}`]);
}
export async function createAssignmentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => {
    const r = await classes.createAssignment(db(), a, id, { chapterId: str(f, "chapterId"), title: str(f, "title"), instructions: str(f, "instructions"), dueAt: str(f, "dueAt") });
    return { ok: `Devoir « ${r.title} » donné à la classe.` };
  }, [`/enseignant/classe/${id}`]);
}
export async function deleteAssignmentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "classId");
  return run(["TEACHER", "SCHOOL_ADMIN"], async (a) => { await classes.deleteAssignment(db(), a, id, str(f, "assignmentId")); return { ok: "Devoir supprimé." }; }, [`/enseignant/classe/${id}`]);
}
export async function joinSchoolAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(["TEACHER"], async (a) => { const s = await schools.joinSchool(db(), a, str(f, "code")); return { ok: `Vous avez rejoint ${s.name}.` }; }, ["/enseignant"]);
}

// ── Responsable d'établissement ──
export async function teacherCodeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "schoolId");
  return run(["SCHOOL_ADMIN", "ADMIN"], async (a) => codeOut(await schools.createTeacherCode(db(), a, id), "Jusqu'à 20 enseignants."), [`/etablissement/${id}`]);
}
export async function removeTeacherAction(_: ActionState, f: FormData): Promise<ActionState> {
  const id = str(f, "schoolId");
  return run(["SCHOOL_ADMIN", "ADMIN"], async (a) => { await schools.removeTeacher(db(), a, id, str(f, "teacherId")); return { ok: "Enseignant retiré ; ses classes ne sont plus rattachées à l'établissement." }; }, [`/etablissement/${id}`]);
}

// ── Administration ──
export async function createSchoolAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  return (async () => {
    try {
      const r = await schools.createSchool(db(), actorOf(s), { name: str(f, "name"), city: str(f, "city"), region: str(f, "region"), adminEmail: str(f, "adminEmail") });
      revalidatePath("/admin/etablissements");
      return { ok: `Établissement « ${r.name} » créé.` };
    } catch (e) { return fail(e); }
  })();
}
export async function userStatusAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    await adminUsers.setUserStatus(db(), actorOf(s), str(f, "userId"), str(f, "status"));
    revalidatePath("/admin/utilisateurs");
    return { ok: str(f, "status") === "SUSPENDED" ? "Compte suspendu : ses sessions sont fermées." : "Compte réactivé." };
  } catch (e) { return fail(e); }
}
export async function userRoleAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const grant = str(f, "grant") === "1";
    await adminUsers.setUserRole(db(), actorOf(s), str(f, "userId"), str(f, "role"), grant);
    revalidatePath("/admin/utilisateurs");
    return { ok: grant ? "Rôle ajouté." : "Rôle retiré." };
  } catch (e) { return fail(e); }
}
export async function studentClassAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const { left } = await adminUsers.setStudentClass(db(), actorOf(s), str(f, "userId"), { levelId: str(f, "levelId"), trackId: str(f, "trackId") });
    revalidatePath("/admin/utilisateurs", "layout");
    return { ok: `Classe changée.${left.length ? ` L'élève a quitté ${left.length > 1 ? "ces groupes" : "ce groupe"} : ${left.join(", ")}.` : ""}` };
  } catch (e) { return fail(e); }
}
export async function createAccountAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const r = await adminUsers.createAccount(db(), actorOf(s), Object.fromEntries(["role", "displayName", "username", "email", "levelId", "trackId", "schoolId"].map((k) => [k, f.get(k) ?? undefined])));
    revalidatePath("/admin/utilisateurs");
    return { ok: "Compte créé. Remettez ce lien à son titulaire : il y choisira son mot de passe.", link: { path: r.path, expiresAt: r.expiresAt.toISOString() } };
  } catch (e) { return fail(e); }
}
export async function passwordLinkAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const r = await adminUsers.createPasswordLink(db(), actorOf(s), str(f, "userId"));
    return { ok: "Lien créé. Les liens précédents de ce compte ne marchent plus.", link: { path: r.path, expiresAt: r.expiresAt.toISOString() } };
  } catch (e) { return fail(e); }
}
export async function deleteAccountAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try { await adminUsers.deleteAccount(db(), actorOf(s), str(f, "userId"), str(f, "confirmation")); } catch (e) { return fail(e); }
  revalidatePath("/admin/utilisateurs");
  redirect("/admin/utilisateurs?supprime=1");
}
export async function helpContactAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    await adminUsers.setHelpContact(db(), actorOf(s), str(f, "contact"));
    revalidatePath("/admin/utilisateurs");
    return { ok: "Contact enregistré." };
  } catch (e) { return fail(e); }
}
