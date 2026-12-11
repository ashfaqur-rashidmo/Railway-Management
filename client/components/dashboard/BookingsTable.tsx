"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { api, type BookingRecord } from "@/lib/api";
import { formatBdt, formatJourneyDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["UNPAID", "CONFIRMED", "CANCELLED"] as const;

function statusPill(status: string) {
  return cn(
    "rounded-full px-2 py-0.5 text-[11px] font-bold tracking-wide",
    status === "CONFIRMED" || status === "PAID"
      ? "bg-emerald-50 text-emerald-700"
      : status === "CANCELLED"
        ? "bg-red-50 text-red-600"
        : "bg-amber-50 text-amber-700",
  );
}

/**
 * All bookings for admin/operator dashboards. Admins can change a
 * booking's status and delete it; operators get the read-only view.
 */
const PAGE_LIMIT = 10;

export function BookingsTable({ admin }: { admin: boolean }) {
  const [bookings, setBookings] = useState<BookingRecord[] | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Server aggregation: $match (status) + $sort + $lookup (latest payment)
  // + $project, paged with $skip/$limit inside $facet.
  const load = useCallback(() => {
    api.bookings
      .list({
        all: true,
        page,
        limit: PAGE_LIMIT,
        ...(statusFilter ? { status: statusFilter } : {}),
      })
      .then((data) => {
        setBookings(data.bookings ?? []);
        setTotal(data.count ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setError(null);
      })
      .catch((err: unknown) => {
        setBookings([]);
        setError(err instanceof Error ? err.message : "Could not load bookings.");
      });
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!bookings) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return bookings;
    return bookings.filter((b) =>
      [
        b.trainName,
        b.pnr ?? "",
        b.contact.email,
        b.contact.mobile,
        ...b.passengers.map((p) => p.fullName),
      ]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [bookings, query]);

  const handleStatus = async (booking: BookingRecord, status: string) => {
    setBusyId(booking._id);
    try {
      await api.bookings.updateStatus(booking._id, status);
      setBookings((current) =>
        current?.map((b) => (b._id === booking._id ? { ...b, status } : b)) ?? null,
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (booking: BookingRecord) => {
    if (!window.confirm(`Delete booking ${booking.pnr ?? booking._id}?`)) return;
    setBusyId(booking._id);
    try {
      await api.bookings.delete(booking._id);
      setBookings((current) => current?.filter((b) => b._id !== booking._id) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Bookings {bookings !== null && `(${total})`}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none transition focus:border-rail"
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <span className="sr-only">Search bookings</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search passenger, email, PNR"
            className="h-10 w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10"
            />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {bookings === null ? (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          {bookings.length === 0 ? "No bookings yet." : "No bookings match your search."}
        </p>
      ) : (
        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="py-2 pr-3 font-medium">Train</th>
                <th className="py-2 pr-3 font-medium">Passenger</th>
                <th className="py-2 pr-3 font-medium">Journey</th>
                <th className="py-2 pr-3 font-medium">Total</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Latest payment</th>
                <th className="py-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((booking) => {
                const confirmed =
                  booking.status === "CONFIRMED" || booking.status === "PAID";
                return (
                  <tr key={booking._id} className="border-b border-slate-50 align-top">
                    <td className="py-3 pr-3">
                      <p className="font-medium text-slate-900">{booking.trainName}</p>
                      <p className="text-xs text-slate-400">
                        {booking.pnr ? `PNR ${booking.pnr}` : booking._id.slice(0, 8)}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="text-slate-700">
                        {booking.passengers.map((p) => p.fullName).join(", ")}
                      </p>
                      <p className="text-xs text-slate-400">{booking.contact.email}</p>
                    </td>
                    <td className="py-3 pr-3 text-slate-600">
                      {formatJourneyDate(booking.date)}
                      <span className="block text-xs text-slate-400">
                        {booking.seats.join(", ")}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-900">
                      {formatBdt(booking.totalAmount)}
                    </td>
                    <td className="py-3 pr-3">
                      {admin ? (
                        <select
                          aria-label={`Status for booking ${booking.pnr ?? booking._id}`}
                          value={booking.status}
                          disabled={busyId === booking._id}
                          onChange={(e) => void handleStatus(booking, e.target.value)}
                          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs font-semibold outline-none transition focus:border-rail disabled:opacity-50"
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                          {(booking.status === "PAID") && <option value="PAID">PAID</option>}
                        </select>
                      ) : (
                        <span className={statusPill(booking.status)}>{booking.status}</span>
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      {booking.latestPayment ? (
                        <>
                          <span className={statusPill(booking.latestPayment.status)}>
                            {booking.latestPayment.status}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-400">
                            {booking.latestPayment.paidWith ||
                              booking.latestPayment.paymentMethod ||
                              "—"}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">No payment yet</span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={
                            confirmed
                              ? `/searchTrain/${booking.trainId}/ticket?bookingId=${booking._id}`
                              : `/searchTrain/${booking.trainId}/payment?bookingId=${booking._id}`
                          }
                          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail"
                        >
                          {confirmed ? "Ticket" : "Pay"}
                        </Link>
                        {admin && (
                          <button
                            type="button"
                            disabled={busyId === booking._id}
                            aria-label={`Delete booking ${booking.pnr ?? booking._id}`}
                            onClick={() => void handleDelete(booking)}
                            className="grid size-8 place-items-center rounded-md border border-slate-200 text-slate-500 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {bookings !== null && total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages} · {total} bookings · $match → $sort →
            $lookup → $project → $facet ($skip/$limit)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
