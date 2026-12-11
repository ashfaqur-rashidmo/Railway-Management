"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarRange,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  Ticket,
  TrainFront,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/roles";

const ROLE_LABELS: Record<UserRole, string> = {
  passenger: "Passenger",
  admin: "Admin",
  operator: "Operator",
};

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type NavGroup = {
  heading?: string;
  items: NavItem[];
};

/**
 * Dashboard navigation per role (see docs/ui-ux-design.md §2).
 * Admin links beyond "Users & roles" point at placeholder pages for
 * now — each screen will be implemented one by one later.
 */
const NAV_BY_ROLE: Record<UserRole, NavGroup[]> = {
  admin: [
    {
      items: [{ href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard }],
    },
    {
      heading: "Manage",
      items: [
        { href: "/dashboard/admin/users", label: "Users & roles", icon: Users },
        { href: "/dashboard/admin/operators", label: "Operators", icon: UserCog },
        { href: "/dashboard/admin/trains", label: "Trains", icon: TrainFront },
        { href: "/dashboard/admin/stations", label: "Stations", icon: MapPin },
        { href: "/dashboard/admin/journeys", label: "Journeys", icon: CalendarRange },
      ],
    },
    {
      heading: "Platform",
      items: [
        { href: "/dashboard/admin/bookings", label: "Bookings", icon: Ticket },
        { href: "/dashboard/admin/payments", label: "Payments", icon: CreditCard },
        { href: "/dashboard/admin/activity", label: "Activity", icon: Activity },
      ],
    },
  ],
  operator: [
    {
      items: [{ href: "/dashboard/operator", label: "Overview", icon: LayoutDashboard }],
    },
    {
      heading: "Manage",
      items: [
        {
          href: "/dashboard/operator/trains",
          label: "Trains",
          icon: TrainFront,
        },
        { href: "/dashboard/operator/journeys", label: "Journeys", icon: CalendarRange },
        { href: "/dashboard/operator/bookings", label: "Bookings", icon: Ticket },
      ],
    },
  ],
  passenger: [
    {
      items: [{ href: "/dashboard/passenger", label: "Overview", icon: LayoutDashboard }],
    },
    {
      heading: "Travel",
      items: [
        { href: "/#search", label: "Search trains", icon: Search },
        { href: "/dashboard/passenger/trains", label: "Trains", icon: TrainFront },
        { href: "/dashboard/passenger/bookings", label: "My bookings", icon: Ticket },
        { href: "/dashboard/passenger/tickets", label: "My tickets", icon: QrCode },
        { href: "/dashboard/passenger/chat", label: "AI chat", icon: MessageCircle },
        { href: "/#help", label: "Help centre", icon: LifeBuoy },
      ],
    },
  ],
};

export function DashboardSidebar({
  role,
  name,
  email,
  homeHref,
}: {
  role: UserRole;
  name: string;
  email?: string;
  homeHref: string;
}) {
  const pathname = usePathname();
  const groups = NAV_BY_ROLE[role];

  const isActive = (href: string) => {
    if (!pathname || href.includes("#") || href === "/") return false;
    if (href === homeHref) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r">
      {/* No brand here: the site navbar already shows it. Keep only the
          role pill on mobile so the current dashboard is still obvious. */}
      <div className="flex justify-end px-4 pt-3 lg:hidden">
        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-rail">
          {ROLE_LABELS[role]}
        </span>
      </div>

      <nav
        className="flex gap-1 overflow-x-auto px-4 py-4 sm:px-5 lg:mt-2 lg:grid lg:overflow-visible lg:py-0"
        aria-label="Dashboard navigation"
      >
        {groups.map((group, groupIndex) => (
          <div key={group.heading ?? groupIndex} className="contents lg:block">
            {group.heading && (
              <p className="mb-1.5 mt-4 hidden px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 lg:block">
                {group.heading}
              </p>
            )}
            <div className="flex gap-1 lg:grid">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={label}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:shrink",
                      active
                        ? "bg-rail text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto hidden p-5 lg:block">
        <div className="rounded-xl border border-slate-200 bg-paper p-4">
          <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
          {email && <p className="mt-0.5 truncate text-xs text-slate-500">{email}</p>}
          <p className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-rail">
            {ROLE_LABELS[role]}
          </p>
        </div>
        <Link
          href="/"
          className="mt-3 inline-flex items-center gap-2 px-1 text-sm font-medium text-slate-500 transition-colors hover:text-rail"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to site
        </Link>
      </div>
    </aside>
  );
}
