"use client";

import { useEffect, useState } from "react";
import { api, type BookingStatsResponse } from "@/lib/api";
import { formatBdt, formatJourneyDate } from "@/lib/format";
import { cn } from "@/lib/utils";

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
 * Booking analytics from GET /bookings/stats — every panel is a MongoDB
 * aggregation pipeline ($group, with $match/$sort/$limit where shown).
 */
export function BookingStats() {
  const [stats, setStats] = useState<BookingStatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.bookings
      .stats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load statistics.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
        {error}
      </p>
    );
  }

  if (!stats) {
    return (
      <section aria-label="Booking statistics" aria-busy="true" className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        ))}
      </section>
    );
  }

  return (
    <section aria-label="Booking statistics" className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-heading text-sm font-bold text-slate-900">
          Bookings by status
        </h2>
        <p className="mt-0.5 font-mono text-[10px] text-slate-400">$group by status</p>
        <dl className="mt-3 space-y-2.5 text-sm">
          {stats.byStatus.map((row) => (
            <div key={row._id} className="flex items-center justify-between gap-3">
              <dt>
                <span className={statusPill(row._id)}>{row._id}</span>
              </dt>
              <dd className="text-right">
                <span className="font-semibold text-slate-900">{row.count}</span>
                <span className="block text-xs text-slate-400">
                  {formatBdt(row.revenue)} revenue
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-slate-100 pt-3 text-sm">
          <span className="text-slate-500">Confirmed revenue: </span>
          <span className="font-bold text-slate-900">
            {formatBdt(stats.totalRevenue)}
          </span>
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-heading text-sm font-bold text-slate-900">
          Top trains by revenue
        </h2>
        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
          $match CONFIRMED → $group → $sort → $limit 5
        </p>
        {stats.byTrain.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No confirmed bookings yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {stats.byTrain.map((row) => (
              <li key={row._id.trainCode} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-900">
                    {row._id.trainName}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {row._id.trainCode} · {row.bookings} booking{row.bookings === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="shrink-0 font-bold text-slate-900">
                  {formatBdt(row.revenue)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-heading text-sm font-bold text-slate-900">
          Revenue by travel date
        </h2>
        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
          $match CONFIRMED → $group by date → $sort → $limit 7
        </p>
        {stats.byDate.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No confirmed bookings yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {stats.byDate.map((row) => (
              <li key={row._id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-medium text-slate-900">
                  {formatJourneyDate(row._id)}
                </span>
                <span className="text-right">
                  <span className="font-bold text-slate-900">{formatBdt(row.revenue)}</span>
                  <span className="block text-xs text-slate-400">
                    {row.bookings} booking{row.bookings === 1 ? "" : "s"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
