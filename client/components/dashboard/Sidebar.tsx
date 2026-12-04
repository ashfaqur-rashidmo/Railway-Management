import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { type UserRole } from "@/lib/roles";

const ROLE_LABELS: Record<UserRole, string> = {
  passenger: "Passenger",
  admin: "Admin",
  operator: "Operator",
};

export function DashboardSidebar({
  role,
  name,
  homeHref,
}: {
  role: UserRole;
  name: string;
  homeHref: string;
}) {
  const navItems = [{ href: homeHref, label: "Overview", icon: LayoutDashboard }];

  return (
    <aside className="flex w-full flex-col border-b border-slate-200 bg-white px-4 py-4 lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r lg:px-5">
      <div className="mb-6">
        <Brand />
      </div>

      <nav className="grid gap-1" aria-label="Dashboard navigation">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-rail"
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto hidden rounded-xl border border-slate-200 bg-paper p-4 lg:block">
        <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
        <p className="mt-1 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-rail">
          {ROLE_LABELS[role]}
        </p>
      </div>
    </aside>
  );
}
