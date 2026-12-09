import Link from "next/link";
import { ArrowRight, CalendarRange, Ticket, TrainFront } from "lucide-react";
import { getSession } from "@/lib/auth-guards";
import { DashboardStats } from "@/components/dashboard/DashboardStats";

const OPERATOR_LINKS = [
  {
    href: "/dashboard/operator/trains",
    label: "Trains",
    description: "Add train information and see every train on the platform.",
    icon: TrainFront,
  },
  {
    href: "/dashboard/operator/journeys",
    label: "Journeys",
    description: "Route segments passengers can search and book.",
    icon: CalendarRange,
  },
  {
    href: "/dashboard/operator/bookings",
    label: "Bookings",
    description: "Passenger bookings across the platform.",
    icon: Ticket,
  },
] as const;

export default async function OperatorDashboardPage() {
  const session = await getSession();
  const name = session?.user.name || session?.user.email || "Operator";

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Operator</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Welcome, {name}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Review trains, journeys, capacity, and bookings.
        </p>
      </header>

      <DashboardStats variant="operator" />

      <section
        aria-label="Operator sections"
        className="grid gap-4 sm:grid-cols-3"
      >
        {OPERATOR_LINKS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-rail/40"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-rail">
              <section.icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-heading text-base font-bold text-slate-900">
              {section.label}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {section.description}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-rail">
              Open
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
