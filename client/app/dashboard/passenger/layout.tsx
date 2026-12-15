import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth-guards";

/** Passenger area: signed-in passengers only (others bounce to their own dashboard). */
export default async function PassengerLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("passenger");
  return children;
}
