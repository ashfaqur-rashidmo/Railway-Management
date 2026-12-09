import Link from "next/link";
import { getSession } from "@/lib/auth-guards";
import { MyBookingsList } from "@/components/dashboard/MyBookingsList";

/** Passenger "My tickets" — only paid/confirmed bookings, as e-tickets. */
export default async function PassengerTicketsPage() {
  const session = await getSession();
  const email = session?.user.email;

  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Passenger</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          My tickets
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Your confirmed e-tickets, ready to show at the gate with your ID.
        </p>
      </header>

      {email ? (
        <MyBookingsList email={email} onlyConfirmed />
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Log in to see your tickets
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Tickets are matched to the email on your account, so log in with
            the same email you booked with.
          </p>
          <Link
            href="/signin"
            className="mt-5 inline-flex items-center rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
          >
            Log in
          </Link>
        </section>
      )}
    </div>
  );
}
