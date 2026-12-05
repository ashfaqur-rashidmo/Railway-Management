import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("passenger") when this screen is implemented.
export default function PassengerBookingsPage() {
  return (
    <PlaceholderPage
      eyebrow="Passenger"
      title="My bookings"
      description="Your booking history will appear here once booking is implemented."
      homeHref="/dashboard/passenger"
    />
  );
}
