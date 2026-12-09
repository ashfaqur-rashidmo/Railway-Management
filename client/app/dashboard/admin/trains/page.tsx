import { TrainsSection } from "@/components/dashboard/TrainsSection";

export default function AdminTrainsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Trains
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          All trains across the platform. Add new ones, activate or
          deactivate them, or delete them.
        </p>
      </header>
      <TrainsSection canManage showAddForm />
    </div>
  );
}
