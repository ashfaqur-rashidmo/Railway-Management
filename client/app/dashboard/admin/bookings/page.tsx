import { BookingsTable } from "@/components/dashboard/BookingsTable";

export default function AdminBookingsPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Bookings
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          All passenger bookings. Change a booking’s status or delete it;
          confirmed bookings link to their e-ticket.
        </p>
      </header>
      <BookingsTable admin />
    </div>
  );
}
