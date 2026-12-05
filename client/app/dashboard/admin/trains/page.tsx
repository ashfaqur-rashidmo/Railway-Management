import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminTrainsPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Trains"
      description="Create and manage trains across the whole platform."
      homeHref="/dashboard/admin"
    />
  );
}
