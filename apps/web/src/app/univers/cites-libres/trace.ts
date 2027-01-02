"use server";

import { requireUser } from "@/server/auth/session";
import { traceDe, type Trace } from "@/server/univers/cites/monde";

/** Ce que la partie de l'élève connecté a laissé au monde. null : il n'y était pas, ou elle n'est pas finie. */
export async function traceAction(id: string): Promise<Trace | null> { return traceDe((await requireUser({ roles: ["STUDENT"] })).user.id, String(id)); }
