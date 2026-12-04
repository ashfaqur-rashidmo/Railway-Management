import { requireRole } from "@/lib/auth-guards";

export default async function PassengerDashboardPage() {
  const session = await requireRole("passenger");
  const name = session.user.name || session.user.email || "Passenger";

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Passenger</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Welcome, {name}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Manage your trips, tickets, and account from one place.
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Tickets & bookings</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          No booking data is connected yet. Your tickets will appear here after booking and payment are implemented.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Account</h2>
        <dl className="mt-4 grid gap-3 text-sm">
          <div className="flex flex-wrap justify-between gap-3 border-b border-slate-100 pb-3">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-medium text-slate-900">{session.user.name || "Not set"}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-3 border-b border-slate-100 pb-3">
            <dt className="text-slate-500">Email</dt>
            <dd className="font-medium text-slate-900">{session.user.email}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <dt className="text-slate-500">Role</dt>
            <dd className="font-medium text-rail">passenger</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
