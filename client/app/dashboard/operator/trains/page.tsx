import { TrainsSection } from "@/components/dashboard/TrainsSection";

export default function OperatorTrainsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Trains
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Add train information for the trains you operate. After a train
          exists, its journeys — date, route, capacity, and fare — are
          scheduled separately under Journeys.
        </p>
      </header>
      <TrainsSection canManage={false} showAddForm />
    </div>
  );
}
