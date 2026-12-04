import { redirect } from "next/navigation";
import { dashboardPathForRole, getUserRole, requireSession } from "@/lib/auth-guards";

export default async function DashboardPage() {
  const session = await requireSession();
  redirect(dashboardPathForRole(getUserRole(session.user.role)));
}
