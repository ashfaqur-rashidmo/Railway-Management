import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminBookingsPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Bookings"
      description="View all passenger bookings across the platform."
      homeHref="/dashboard/admin"
    />
  );
}
