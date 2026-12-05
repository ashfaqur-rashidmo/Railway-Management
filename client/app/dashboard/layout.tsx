import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { dashboardPathForRole, getUserRole, requireSession } from "@/lib/auth-guards";

/**
 * Shared dashboard shell for passenger, operator, and admin.
 * Every dashboard route requires a signed-in session (see
 * `requireSession`); per-role pages additionally check their role.
 */

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await requireSession();
  const role = getUserRole(session.user.role);
  const name = session.user.name || session.user.email || "Account";
  const homeHref = dashboardPathForRole(role);

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <DashboardSidebar
        role={role}
        name={name}
        email={session.user.email}
        homeHref={homeHref}
      />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {children}
      </main>
    </div>
  );
}
