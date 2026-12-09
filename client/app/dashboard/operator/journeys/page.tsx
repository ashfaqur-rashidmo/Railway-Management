import { JourneysTable } from "@/components/dashboard/JourneysTable";

export default function OperatorJourneysPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Journeys
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Route segments passengers can search and book, derived from each
          train’s route.
        </p>
      </header>
      <JourneysTable />
    </div>
  );
}
