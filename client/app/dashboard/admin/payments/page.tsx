import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminPaymentsPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Payments"
      description="View all payment records, including cases flagged for manual refund handling."
      homeHref="/dashboard/admin"
    />
  );
}
