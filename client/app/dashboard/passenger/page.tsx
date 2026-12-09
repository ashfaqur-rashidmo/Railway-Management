import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSession } from "@/lib/auth-guards";
import { DashboardStats } from "@/components/dashboard/DashboardStats";

export default async function PassengerDashboardPage() {
  const session = await getSession();
  const user = session?.user;
  const name = user?.name || user?.email || "Passenger";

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

      <DashboardStats variant="passenger" email={user?.email} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Tickets & bookings</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Your trips booked with this email live in My bookings — view paid
          e-tickets there, or finish paying for a saved booking.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/passenger/bookings"
            className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
          >
            View my bookings
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/dashboard/passenger/tickets"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-rail hover:text-rail"
          >
            View my tickets
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Account</h2>
        {user ? (
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex flex-wrap justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium text-slate-900">{user.name || "Not set"}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-3 border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{user.email}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-3">
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium text-rail">passenger</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm leading-6 text-slate-600">
            You are browsing as a guest.{" "}
            <Link href="/signin" className="font-semibold text-rail underline underline-offset-2">
              Log in
            </Link>{" "}
            to see bookings made with your account email.
          </p>
        )}
      </section>
    </div>
  );
}
