import "@/components/univers/ecole-des-jeux/ecole.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceEcole } from "@/components/univers/ecole-des-jeux/ambiance";
import { getE } from "@/i18n/ecole-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getE(); return { title: t.name }; }
export const viewport: Viewport = { themeColor: "#0a1f1c" };
export default async function EcoleLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceEcole><div className="ecole">{children}</div></AmbianceEcole>;
}
