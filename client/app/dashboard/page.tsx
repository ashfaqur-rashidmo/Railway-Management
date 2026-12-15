import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth-guards";
import { dashboardPathForRole, getUserRole } from "@/lib/roles";

/** /dashboard routes a signed-in user to their role's dashboard. */
export default async function DashboardPage() {
  const session = await requireSession();
  const role = (session.user as { role?: unknown } | undefined)?.role;
  redirect(dashboardPathForRole(getUserRole(role)));
}
