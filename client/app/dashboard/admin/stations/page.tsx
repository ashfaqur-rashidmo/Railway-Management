import { StationsSection } from "@/components/dashboard/StationsSection";

export default function AdminStationsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Stations
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Create and manage railway stations. Deactivating a station hides
          it from new searches.
        </p>
      </header>
      <StationsSection />
    </div>
  );
}
