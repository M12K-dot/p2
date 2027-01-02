import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { system } from "@/server/db";
import { reconcile } from "@/server/billing/service";

export const dynamic = "force-dynamic";

/**
 * Rapprochement des paiements, à appeler toutes les 10 à 15 minutes par un
 * planificateur avec l'en-tête « Authorization: Bearer $CRON_SECRET ».
 * Revérifie les paiements en attente, expire les demandes oubliées et les
 * abonnements échus.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 24) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const r = await reconcile(system("rapprochement planifié des paiements"));
  return NextResponse.json(r, { headers: { "cache-control": "no-store" } });
}
export const GET = POST;
