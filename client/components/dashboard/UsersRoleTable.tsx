"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Search } from "lucide-react";
import { RoleSelect } from "@/components/auth/RoleSelect";
import type { ManagedUser } from "@/lib/admin-users";
import type { UserRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<UserRole, string> = {
  passenger: "Passenger",
  operator: "Operator",
  admin: "Admin",
};

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  passenger: "bg-slate-100 text-slate-700",
  operator: "bg-amber-50 text-amber-700",
  admin: "bg-emerald-50 text-rail",
};

type Status = { kind: "success" | "error"; message: string } | null;

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function initials(user: ManagedUser): string {
  const source = user.name.trim() || user.email.trim();
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function UsersRoleTable({
  initialUsers,
  currentUserId,
}: {
  initialUsers: ManagedUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<ManagedUser[]>(initialUsers);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [query, setQuery] = useState("");

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return users;
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(needle) ||
        user.email.toLowerCase().includes(needle)
    );
  }, [users, query]);

  const counts = useMemo(() => {
    const result: Record<UserRole, number> = {
      passenger: 0,
      operator: 0,
      admin: 0,
    };
    for (const user of users) result[user.role] += 1;
    return result;
  }, [users]);

  async function handleRoleChange(user: ManagedUser, nextRole: UserRole) {
    if (nextRole === user.role || savingId) return;

    const displayName = user.name || user.email || "This user";
    const isSensitiveChange = user.role === "admin" || nextRole === "admin";
    if (
      isSensitiveChange &&
      !window.confirm(
        `Change ${displayName} from ${ROLE_LABELS[user.role]} to ${ROLE_LABELS[nextRole]}?`
      )
    ) {
      return;
    }

    setSavingId(user.id);
    setStatus(null);

    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = (await response.json().catch(() => null)) as {
        user?: ManagedUser;
        error?: { message?: string };
      } | null;

      if (!response.ok || !data?.user) {
        throw new Error(
          data?.error?.message ?? "Could not update this user's role. Try again."
        );
      }

      const updatedUser = data.user;
      setUsers((current) =>
        current.map((entry) => (entry.id === updatedUser.id ? updatedUser : entry))
      );
      setStatus({
        kind: "success",
        message: `${displayName} is now ${ROLE_LABELS[updatedUser.role]}.`,
      });

      // Refresh the shell so the sidebar reflects a role change made
      // to the signed-in user's own account.
      if (updatedUser.id === currentUserId) {
        router.refresh();
      }
    } catch (error) {
      setStatus({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not update this user's role. Try again.",
      });
    } finally {
      setSavingId(null);
    }
  }

  const stats: { label: string; value: number }[] = [
    { label: "Total users", value: users.length },
    { label: "Passengers", value: counts.passenger },
    { label: "Operators", value: counts.operator },
    { label: "Admins", value: counts.admin },
  ];

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="font-heading text-2xl font-bold text-slate-900">
              {stat.value}
            </p>
            <p className="mt-1 text-xs font-medium text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {status && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
            status.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          )}
        >
          {status.kind === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">All users</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Pick a new role — it is saved straight away.
            </p>
          </div>
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Search users by name or email</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or email"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-rail focus:ring-2 focus:ring-rail/20"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th scope="col" className="px-5 py-3">User</th>
                <th scope="col" className="px-5 py-3">Current role</th>
                <th scope="col" className="px-5 py-3">Joined</th>
                <th scope="col" className="px-5 py-3">Assign role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => {
                const displayName = user.name || "No name";
                const isSaving = savingId === user.id;
                return (
                  <tr key={user.id} className="align-middle">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-bold text-rail"
                          aria-hidden="true"
                        >
                          {initials(user) || "?"}
                        </span>
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                            {displayName}
                            {user.id === currentUserId && (
                              <span className="rounded-full bg-rail px-2 py-0.5 text-[10px] font-semibold text-white">
                                You
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-slate-500">
                            {user.email}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                          ROLE_BADGE_STYLES[user.role]
                        )}
                      >
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <RoleSelect
                          value={user.role}
                          disabled={isSaving}
                          ariaLabel={`Assign role for ${displayName}`}
                          onValueChange={(nextRole) =>
                            void handleRoleChange(user, nextRole)
                          }
                          className="w-36"
                        />
                        {isSaving && (
                          <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                            Saving…
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    {users.length === 0
                      ? "No users found yet."
                      : "No users match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
