import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth-guards";

/** Operator area: signed-in operators only (others bounce to their own dashboard). */
export default async function OperatorLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("operator");
  return children;
}
