import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DEFAULT_USER_ROLE, USER_ROLES, type UserRole } from "@/lib/roles";

export type AuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export function isUserRole(role: unknown): role is UserRole {
  return typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);
}

export function getUserRole(role: unknown): UserRole {
  return isUserRole(role) ? role : DEFAULT_USER_ROLE;
}

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    case "passenger":
      return "/dashboard/passenger";
  }
}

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
