import { redirect } from "next/navigation";
import { homeFor, requireUser } from "@/server/auth/session";

export default async function TableauDeBord() {
  const s = await requireUser();
  redirect(homeFor(s.user.roles));
}
