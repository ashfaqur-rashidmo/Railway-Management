import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarRange,
  CreditCard,
  MapPin,
  Ticket,
  TrainFront,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { getSession } from "@/lib/auth-guards";
import { DashboardStats } from "@/components/dashboard/DashboardStats";

type AdminSection = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  implemented: boolean;
};

const ADMIN_SECTIONS: AdminSection[] = [
  {
    href: "/dashboard/admin/users",
    label: "Users & roles",
    description: "Mark users as passenger, operator, or admin.",
    icon: Users,
    implemented: true,
  },
  {
    href: "/dashboard/admin/operators",
    label: "Operators",
    description: "Manage operator accounts and train assignments.",
    icon: UserCog,
    implemented: true,
  },
  {
    href: "/dashboard/admin/trains",
    label: "Trains",
    description: "Manage trains across the whole platform.",
    icon: TrainFront,
    implemented: true,
  },
  {
    href: "/dashboard/admin/stations",
    label: "Stations",
    description: "Create and manage railway stations.",
    icon: MapPin,
    implemented: true,
  },
  {
    href: "/dashboard/admin/journeys",
    label: "Journeys",
    description: "Schedule journeys with capacity up to 100 seats.",
    icon: CalendarRange,
    implemented: true,
  },
  {
    href: "/dashboard/admin/bookings",
    label: "Bookings",
    description: "View all passenger bookings.",
    icon: Ticket,
    implemented: true,
  },
  {
    href: "/dashboard/admin/payments",
    label: "Payments",
    description: "View payment records and flagged cases.",
    icon: CreditCard,
    implemented: true,
  },
  {
    href: "/dashboard/admin/activity",
    label: "Activity",
    description: "Monitor platform activity.",
    icon: Activity,
    implemented: true,
  },
];

export default async function AdminDashboardPage() {
  const session = await getSession();
  const name = session?.user.name || session?.user.email || "Admin";

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Welcome, {name}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Manage users, operators, trains, stations, journeys, bookings,
          payments, and platform activity from here.
        </p>
      </header>

      <DashboardStats variant="admin" />

      <section
        aria-label="Admin sections"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {ADMIN_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-rail/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-rail">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                {section.implemented ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-rail">
                    Ready
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                    Coming soon
                  </span>
                )}
              </div>
              <h2 className="mt-4 font-heading text-base font-bold text-slate-900">
                {section.label}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {section.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-rail">
                Open
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
