import { BookingsTable } from "@/components/dashboard/BookingsTable";
import { BookingStats } from "@/components/dashboard/BookingStats";
import { PaymentsTable } from "@/components/dashboard/PaymentsTable";

export default function AdminActivityPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Activity
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          The latest bookings and payment attempts across the platform.
        </p>
      </header>
      <BookingStats />
      <BookingsTable admin />
      <PaymentsTable />
    </div>
  );
}
