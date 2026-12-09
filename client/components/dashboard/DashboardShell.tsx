"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { useSession } from "@/lib/auth-client";
import { dashboardPathForRole, getUserRole, type UserRole } from "@/lib/roles";

/**
 * Dashboard shell without auth enforcement for now (security/guards will
 * be added back later): the sidebar role follows the URL segment
 * (/dashboard/admin | /operator | passenger), and the signed-in user's
 * name/email are shown when a session happens to exist.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { data: session } = useSession();

  const segment = pathname.split("/").filter(Boolean)[1];
  const role: UserRole =
    segment === "admin" || segment === "operator" || segment === "passenger"
      ? segment
      : "passenger";

  const user = session?.user;
  const rawRole = (user as { role?: unknown } | undefined)?.role;
  const effectiveRole = user ? getUserRole(rawRole) : role;

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <DashboardSidebar
        role={effectiveRole}
        name={user?.name || user?.email || "Guest"}
        email={user?.email}
        homeHref={dashboardPathForRole(effectiveRole)}
      />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {children}
      </main>
    </div>
  );
}
