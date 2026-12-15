import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth-guards";

/** Admin area: signed-in admins only (others bounce to their own dashboard). */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("admin");
  return children;
}
