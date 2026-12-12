"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Ticket } from "lucide-react";
import { api, type BookingRecord } from "@/lib/api";
import { formatBdt, formatJourneyDate } from "@/lib/format";
import { cn } from "@/lib/utils";

function seatNumbers(booking: BookingRecord): string {
  return booking.seats
    .map((seat) => seat.split("-").pop() ?? seat)
    .join(", ");
}

function BookingCard({ booking }: { booking: BookingRecord }) {
  const confirmed =
    booking.status === "CONFIRMED" || booking.status === "PAID";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-bold text-slate-900">
            {booking.trainName}{" "}
            <span className="font-mono text-xs font-medium text-slate-400">
              #{booking.trainCode}
            </span>
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            {booking.origin ?? "Departure"} {booking.departureTime ?? ""}{" "}
            → {booking.destination ?? "Arrival"} {booking.arrivalTime ?? ""}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {formatJourneyDate(booking.date)} · {booking.className} · Coach{" "}
            {booking.coachCode} · Seats {seatNumbers(booking)}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide",
            confirmed
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700",
          )}
        >
          {booking.status}
        </span>
      </div>

      <p className="mt-3 text-xs leading-5 text-slate-500">
        {booking.passengers.map((p) => p.fullName).join(" · ")}
        {booking.pnr && (
          <>
            {" · PNR "}
            <span className="font-mono font-bold tracking-wider text-slate-700">
              {booking.pnr}
            </span>
          </>
        )}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-sm text-slate-500">
          {confirmed ? "Total paid" : "Total to pay"}{" "}
          <span className="text-base font-bold text-slate-900">
            {formatBdt(booking.totalAmount)}
          </span>
        </p>
        {confirmed ? (
          <Link
            href={`/searchTrain/${booking.trainId}/ticket?bookingId=${booking._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
          >
            View ticket
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <Link
            href={`/searchTrain/${booking.trainId}/payment?bookingId=${booking._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
          >
            Complete payment
            <ArrowRight className="size-4" />
          </Link>
        )}
      </div>
    </article>
  );
}

/**
 * The signed-in passenger's bookings, fetched in the browser by email.
 * With onlyConfirmed, unpaid bookings are hidden (My tickets page).
 */
export function MyBookingsList({
  email,
  onlyConfirmed = false,
}: {
  email: string;
  onlyConfirmed?: boolean;
}) {
  const [bookings, setBookings] = useState<BookingRecord[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.bookings
      .list({ email, page: 1, pageSize: 20 })
      .then((data) => {
        setBookings(data.bookings ?? []);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        setBookings(null);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Could not load your bookings. Please try again.",
        );
      });
  }, [email]);

  useEffect(() => {
    load();
  }, [load]);

  if (bookings === null && !loadError) {
    return (
      <div className="grid gap-4" aria-busy="true">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
        <h2 className="font-heading text-base font-bold text-slate-900">
          Couldn’t load your bookings
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {loadError}
        </p>
        <button
          type="button"
          onClick={load}
          className="mt-4 inline-flex items-center rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
        >
          Try again
        </button>
      </section>
    );
  }

  const visibleBookings = onlyConfirmed
    ? (bookings ?? []).filter(
        (b) => b.status === "CONFIRMED" || b.status === "PAID",
      )
    : (bookings ?? []);

  if (!visibleBookings || visibleBookings.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-rail/10 text-rail">
          <Ticket className="size-6" />
        </span>
        <h2 className="mt-4 font-heading text-lg font-bold text-slate-900">
          {onlyConfirmed ? "No tickets yet" : "No bookings yet"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          {onlyConfirmed
            ? "Paid bookings show their e-ticket here. Complete a payment and your ticket will appear."
            : "When you book with this email, your trips will appear here — paid ones with their e-ticket ready to view."}
        </p>
        <Link
          href="/searchTrain"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
        >
          Search trains
          <ArrowRight className="size-4" />
        </Link>
      </section>
    );
  }

  return (
    <>
      <p className="text-sm text-slate-500">
        {visibleBookings.length} {onlyConfirmed ? "ticket" : "booking"}
        {visibleBookings.length === 1 ? "" : "s"}
      </p>
      <div className="grid gap-4">
        {visibleBookings.map((booking) => (
          <BookingCard key={booking._id} booking={booking} />
        ))}
      </div>
    </>
  );
}
