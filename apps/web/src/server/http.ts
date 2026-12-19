import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ForbiddenError } from "./authz";

/** Réponse d'erreur homogène pour les route handlers ; jamais de détail interne. */
export function errorResponse(e: unknown) {
  if (e instanceof ForbiddenError) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (e instanceof ZodError) return NextResponse.json({ error: "invalid_input", issues: e.issues.map((i) => ({ path: i.path, message: i.message })) }, { status: 400 });
  console.error(e);
  return NextResponse.json({ error: "internal_error" }, { status: 500 });
}

/** Protection CSRF des route handlers mutants : l'origine doit être la nôtre. */
export function sameOrigin(req: Request, appUrl: string): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(appUrl).host;
  } catch {
    return false;
  }
}
