import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("operator") when this screen is implemented.
export default function OperatorBookingsPage() {
  return (
    <PlaceholderPage
      eyebrow="Operator"
      title="Bookings"
      description="View bookings for your assigned trains."
      homeHref="/dashboard/operator"
    />
  );
}
