import { PlaceholderPage } from "@/components/dashboard/PlaceholderPage";

// TODO: Protect with requireRole("admin") when this screen is implemented.
export default function AdminActivityPage() {
  return (
    <PlaceholderPage
      eyebrow="Admin"
      title="Activity"
      description="Monitor platform activity and flagged manual-handling cases."
      homeHref="/dashboard/admin"
    />
  );
}
