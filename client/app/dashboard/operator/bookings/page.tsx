import { BookingsTable } from "@/components/dashboard/BookingsTable";

export default function OperatorBookingsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Bookings
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Passenger bookings across the platform (read-only here — admins
          manage statuses and deletions).
        </p>
      </header>
      <BookingsTable admin={false} />
    </div>
  );
}
