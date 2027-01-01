import "@/components/univers/grand-comptoir/comptoir.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/grand-comptoir/ambiance";
import { getG } from "@/i18n/comptoir-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { g } = await getG(); return { title: g.nom }; }
export const viewport: Viewport = { themeColor: "#fde3d2" };
export default async function ComptoirLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="comptoir">{children}</div></AmbianceProvider>;
}
