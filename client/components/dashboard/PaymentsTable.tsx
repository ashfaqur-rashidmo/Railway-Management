"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type PaymentRecordFront } from "@/lib/api";
import { TablePagination } from "@/components/dashboard/TablePagination";
import { formatBdt } from "@/lib/format";
import { cn } from "@/lib/utils";

function formatDateTime(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} ${date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
}

function statusPill(status: string) {
  return cn(
    "rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide",
    status === "SUCCESS"
      ? "bg-emerald-50 text-emerald-700"
      : status === "CANCELLED"
        ? "bg-amber-50 text-amber-700"
        : "bg-red-50 text-red-600",
  );
}

/** All payment records (admin dashboard), newest first. */
export function PaymentsTable() {
  const [payments, setPayments] = useState<PaymentRecordFront[] | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.payment
      .list()
      .then((data) => {
        setPayments(data.payments ?? []);
        setError(null);
      })
      .catch((err: unknown) => {
        setPayments([]);
        setError(err instanceof Error ? err.message : "Could not load payments.");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(
    1,
    Math.ceil((payments?.length ?? 0) / PAGE_SIZE),
  );
  const pageRows = (payments ?? []).slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-heading text-lg font-bold text-slate-900">
        Payments {payments !== null && `(${payments.length})`}
      </h2>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {payments === null ? (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          No payment records yet. Successful, failed and cancelled attempts
          will appear here.
        </p>
      ) : (
        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="py-2 pr-3 font-medium">When</th>
                <th className="py-2 pr-3 font-medium">Booking / PNR</th>
                <th className="py-2 pr-3 font-medium">Transaction</th>
                <th className="py-2 pr-3 font-medium">Method</th>
                <th className="py-2 pr-3 font-medium">Amount</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((payment) => (
                <tr key={payment._id} className="border-b border-slate-50 align-top">
                  <td className="whitespace-nowrap py-3 pr-3 text-slate-600">
                    {formatDateTime(payment.createdAt)}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-mono text-xs font-semibold text-slate-700">
                      {payment.pnr ?? payment.bookingId.slice(0, 10)}
                    </p>
                    <p className="text-xs text-slate-400">{payment.bookingId}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-mono text-xs text-slate-600">{payment.tranId}</p>
                    {payment.bankTranId && (
                      <p className="font-mono text-[11px] text-slate-400">{payment.bankTranId}</p>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-slate-600">
                    {payment.paidWith || payment.paymentMethod || "—"}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-slate-900">
                    {formatBdt(payment.amount)}
                  </td>
                  <td className="py-3">
                    <span className={statusPill(payment.status)}>{payment.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {payments !== null && payments.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages} · {payments.length} payments
          </p>
          <TablePagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
