import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminOperatorsPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Operators"
      description="Manage operator accounts and assign them to trains."
      homeHref="/dashboard/admin"
    />
  );
}
