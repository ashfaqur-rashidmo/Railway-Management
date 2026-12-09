import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

/**
 * Shared dashboard shell for passenger, operator, and admin.
 * Auth/role enforcement is intentionally OFF for now so the dashboards
 * can be built and tested easily — re-enable requireSession/requireRole
 * (lib/auth-guards.ts) before production.
 */
export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
