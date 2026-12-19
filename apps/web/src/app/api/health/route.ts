import { NextResponse } from "next/server";
import { system } from "@/server/db";

export const dynamic = "force-dynamic";

/** Sonde de disponibilité : l'application répond et la base est joignable. */
export async function GET() {
  try {
    await system("health").$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ status: "degraded", database: "unreachable" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
