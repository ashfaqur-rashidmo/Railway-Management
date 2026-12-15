import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listUsers } from "@/lib/admin-users";
import { listPendingInvitations } from "@/lib/operator-invitations";
import { InviteOperatorForm } from "@/components/dashboard/InviteOperatorForm";

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminOperatorsPage() {
  const [users, pendingInvitations] = await Promise.all([
    listUsers(),
    listPendingInvitations(),
  ]);
  const operators = users.filter((user) => user.role === "operator");

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">Admin · Manage</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          Operators
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">
          Accounts with the operator role. Promote or demote anyone from{" "}
          <Link href="/dashboard/admin/users" className="font-semibold text-rail underline underline-offset-2">
            Users &amp; roles
          </Link>
          .
        </p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Invite an operator
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          The person gets a single-use email link (valid 7 days) to create
          their account. The OPERATOR role is assigned only after they
          accept — existing accounts are never changed by an invitation.
        </p>
        <InviteOperatorForm />

        {pendingInvitations.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Pending invitations ({pendingInvitations.length})
            </h3>
            <ul className="mt-2 divide-y divide-slate-100">
              {pendingInvitations.map((invitation) => (
                <li key={invitation.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {invitation.name}
                    </p>
                    <p className="truncate text-xs text-slate-400">{invitation.email}</p>
                  </div>
                  <span className="text-xs text-slate-400">
                    Expires {formatDate(invitation.expiresAt)}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
                    Invited
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Operator accounts {operators.length > 0 && `(${operators.length})`}
        </h2>
        {operators.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No operators yet. Invite one above, or mark an existing user
            as Operator in Users &amp; roles and they will appear here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {operators.map((operator) => (
              <li key={operator.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {operator.name || "—"}
                  </p>
                  <p className="truncate text-xs text-slate-400">{operator.email}</p>
                </div>
                <span className="text-xs text-slate-400">
                  Joined {formatDate(operator.createdAt)}
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                  Operator
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/dashboard/admin/users"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-rail transition hover:text-rail-soft"
        >
          Manage roles
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </div>
  );
}
