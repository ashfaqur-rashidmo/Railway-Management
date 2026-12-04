import { requireRole } from "@/lib/auth-guards";

export default async function OperatorDashboardPage() {
  const session = await requireRole("operator");
  const name = session.user.name || session.user.email || "Operator";

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Welcome, {name}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Review assigned trains, journeys, capacity, and bookings.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Assigned trains</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          No operator data is connected yet. Assigned trains will appear here once operator assignments are implemented.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Role scope</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Operator access is checked server-side. Only users with the <span className="font-medium text-slate-900">operator</span> role can open this page.
        </p>
      </section>
    </div>
  );
}
