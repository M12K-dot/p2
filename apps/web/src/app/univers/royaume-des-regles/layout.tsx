import "@/components/univers/royaume-des-regles/regles.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/royaume-des-regles/ambiance";
import { getR } from "@/i18n/royaume-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { r } = await getR(); return { title: r.name }; }
export const viewport: Viewport = { themeColor: "#ff9ec4" };
export default async function RoyaumeLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="regles">{children}</div></AmbianceProvider>;
}
