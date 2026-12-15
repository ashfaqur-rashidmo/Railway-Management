import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { requireSession } from "@/lib/auth-guards";

/**
 * Shared dashboard shell for passenger, operator, and admin.
 * A verified Better Auth session is required (unverified users cannot
 * sign in); each role segment adds its own role guard in its layout.
 */
export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireSession();

  return <DashboardShell>{children}</DashboardShell>;
}
