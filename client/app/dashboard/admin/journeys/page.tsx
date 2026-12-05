import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminJourneysPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Journeys"
      description="Schedule journeys with origin, destination, date, fare, and a capacity of at most 100 seats."
      homeHref="/dashboard/admin"
    />
  );
}
