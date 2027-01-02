import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { getSession } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { matchView } from "@/server/univers/service";

/** L'état d'une partie, relu toutes les deux secondes pendant l'attente. `v` : version connue ; 204 si rien n'a bougé. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const s = await getSession(), { id } = await params;
  if (!s || !s.mfaPassed) return NextResponse.json({ error: "Session expirée." }, { status: 401 });
  const v = z.coerce.number().int().min(0).safeParse(req.nextUrl.searchParams.get("v") ?? undefined);
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Partie introuvable." }, { status: 404 });
  try {
    const view = await matchView(s.user.id, id, { lang: await getLocale(), ...(v.success ? { since: v.data } : {}) });
    return view ? NextResponse.json(view) : new NextResponse(null, { status: 204 });
  } catch (e) { if (e instanceof LearningError) return NextResponse.json({ error: e.message }, { status: e.status }); throw e; }
}
