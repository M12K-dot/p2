import type { RoleCode } from "@p2/db";

export type Tone = "eleve" | "parent" | "enseignant" | "admin";

/** Ambiance visuelle de l'espace principal d'un utilisateur. */
export function toneFor(roles: RoleCode[]): Tone {
  if (roles.includes("ADMIN")) return "admin";
  if (roles.includes("TEACHER") || roles.includes("SCHOOL_ADMIN")) return "enseignant";
  if (roles.includes("PARENT")) return "parent";
  return "eleve";
}
