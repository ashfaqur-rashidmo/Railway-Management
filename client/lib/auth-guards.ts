import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  dashboardPathForRole,
  getUserRole,
  type UserRole,
} from "@/lib/roles";

export { dashboardPathForRole, getUserRole, isUserRole } from "@/lib/roles";

export type AuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export async function getSession(): Promise<AuthSession | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();

  if (!session) {
    redirect("/signin");
  }

  return session;
}

export async function requireRole(role: UserRole): Promise<AuthSession> {
  const session = await requireSession();
  const currentRole = getUserRole(session.user.role);

  if (currentRole !== role) {
    redirect(dashboardPathForRole(currentRole));
  }

  return session;
}
