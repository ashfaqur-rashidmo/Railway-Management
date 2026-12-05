import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminStationsPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Stations"
      description="Create and manage railway stations."
      homeHref="/dashboard/admin"
    />
  );
}
