import { Info } from "lucide-react";
import { UsersRoleTable } from "@/components/dashboard/UsersRoleTable";
import { listUsers } from "@/lib/admin-users";
import { requireSession } from "@/lib/auth-guards";

// NOTE: This page is intentionally NOT restricted to admins yet — any
// signed-in user can open it so it can be built and tested. The
// dashboard layout already requires a session. Before production,
// protect this page and /api/admin/users with the admin role
// (see docs/api-design.md §2.4 and docs/security.md).
export default async function AdminUsersPage() {
  const session = await requireSession();
  const users = await listUsers();

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Users &amp; roles
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Mark someone as a passenger, operator, or admin. Changes are
          saved immediately and take effect the next time they use the app.
        </p>
      </header>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <span className="font-semibold">Open for now:</span> this page is
          not restricted to admins yet, so it can be built and tested. It
          will be locked to the admin role before production.
        </p>
      </div>

      <UsersRoleTable initialUsers={users} currentUserId={session.user.id} />
    </div>
  );
}
