import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("passenger") when this screen is implemented.
export default function PassengerTicketsPage() {
  return (
    <PlaceholderPage
      eyebrow="Passenger"
      title="My tickets"
      description="Your digital tickets will appear here once booking and payment are implemented."
      homeHref="/dashboard/passenger"
    />
  );
}
