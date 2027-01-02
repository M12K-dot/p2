import "@/components/univers/atelier-d-or/atelier.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/atelier-d-or/ambiance";
import { getA } from "@/i18n/atelier-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getA(); return { title: t.name }; }
export const viewport: Viewport = { themeColor: "#efeafc" };
export default async function AtelierLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="orfevre">{children}</div></AmbianceProvider>;
}
