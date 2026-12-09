import { redirect } from "next/navigation";

/** /dashboard lands on the passenger dashboard (role guards return later). */
export default function DashboardPage() {
  redirect("/dashboard/passenger");
}
