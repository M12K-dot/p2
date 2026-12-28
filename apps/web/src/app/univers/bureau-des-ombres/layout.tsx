import "@/components/univers/bureau-des-ombres/bureau.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AmbianceProvider } from "@/components/univers/bureau-des-ombres/ambiance";
import { getB } from "@/i18n/bureau-server";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata(): Promise<Metadata> { const { b } = await getB(); return { title: b.name }; }
export const viewport: Viewport = { themeColor: "#1b3538" };
export default async function BureauLayout({ children }: { children: ReactNode }) {
  await requireUser({ roles: ["STUDENT"] });
  return <AmbianceProvider><div className="ombres">{children}</div></AmbianceProvider>;
}
