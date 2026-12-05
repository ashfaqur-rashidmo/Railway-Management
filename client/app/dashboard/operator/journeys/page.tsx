import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("operator") when this screen is implemented.
export default function OperatorJourneysPage() {
  return (
    <PlaceholderPage
      eyebrow="Operator"
      title="Journeys"
      description="Schedule journeys and set capacity for your assigned trains."
      homeHref="/dashboard/operator"
    />
  );
}
