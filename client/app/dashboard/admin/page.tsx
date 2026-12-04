import { requireRole } from "@/lib/auth-guards";
import { USER_ROLES } from "@/lib/roles";

export default async function AdminDashboardPage() {
  const session = await requireRole("admin");
  const name = session.user.name || session.user.email || "Admin";

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Welcome, {name}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Manage users, roles, operators, trains, bookings, payments, and platform activity.
        </p>
      </header>

      <section id="users-roles" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Users & roles</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Supported roles are shown below. Admin role assignment is server-side only; no user-management API is connected yet.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {USER_ROLES.map((role) => (
            <li key={role} className="rounded-full border border-slate-200 bg-paper px-3 py-1 text-sm font-medium text-slate-800">
              {role}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">Platform data</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          No admin data source is connected yet. This page is protected server-side to admins only.
        </p>
      </section>
    </div>
  );
}
