import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("operator") when this screen is implemented.
export default function OperatorTrainsPage() {
  return (
    <PlaceholderPage
      eyebrow="Operator"
      title="Assigned trains"
      description="View and manage only the trains assigned to you."
      homeHref="/dashboard/operator"
    />
  );
}
