import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-guards";
import { dashboardPathForRole, getUserRole } from "@/lib/roles";

/**
 * /dashboard routes by the signed-in user's role (guards stay off for
 * now: signed-out visitors land on the passenger dashboard).
 */
export default async function DashboardPage() {
  const session = await getSession();
  const role = (session?.user as { role?: unknown } | undefined)?.role;
  redirect(dashboardPathForRole(getUserRole(role)));
}
