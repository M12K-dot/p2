import { NextResponse } from "next/server";
import { system } from "@/server/db";
import { rpOrNull } from "@/server/auth/deps";

export const dynamic = "force-dynamic";

/**
 * Sonde de disponibilité : l'application répond et la base est joignable.
 * `passkeys` : l'adresse ouverte est bien celle d'APP_URL, sans quoi Face ID ne marche pas ici.
 */
export async function GET(req: Request) {
  try {
    await system("health").$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", passkeys: rpOrNull()?.rpId === (req.headers.get("host") ?? "").replace(/:\d+$/, "") }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "degraded", database: "unreachable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
