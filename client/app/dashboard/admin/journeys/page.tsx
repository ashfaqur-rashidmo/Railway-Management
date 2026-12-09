import { JourneysTable } from "@/components/dashboard/JourneysTable";

export default function AdminJourneysPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Journeys
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Every route segment from every train’s route — the journeys
          passengers can search and book.
        </p>
      </header>
      <JourneysTable />
    </div>
  );
}
