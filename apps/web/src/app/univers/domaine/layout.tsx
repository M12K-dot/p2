import "@/components/univers/domaine/domaine.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/domaine/ambiance";
import { getD } from "@/i18n/domaine-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { d } = await getD(); return { title: d.name }; }
export const viewport: Viewport = { themeColor: "#8a5fa3" };
export default async function DomaineLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="domaine">{children}</div></AmbianceProvider>;
}
