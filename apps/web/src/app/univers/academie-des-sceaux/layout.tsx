import "@/components/univers/academie-des-sceaux/academie.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/academie-des-sceaux/ambiance";
import { getA } from "@/i18n/univers-academie-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { a } = await getA(); return { title: a.name }; }
export const viewport: Viewport = { themeColor: "#061a1d" };
export default async function AcademieLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="sceaux">{children}</div></AmbianceProvider>;
}
