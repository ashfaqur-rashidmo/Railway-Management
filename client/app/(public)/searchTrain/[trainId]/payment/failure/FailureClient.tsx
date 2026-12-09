"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, RotateCcw, X } from "lucide-react";
import { Container } from "@/components/ui/container";
import { BookingStepper } from "@/components/trip";
import { api, type BookingRecord } from "@/lib/api";
import { formatBdt } from "@/lib/format";
import { PASSENGER_SELECTION_KEY, type PassengerSelection } from "@/lib/passengers";
import { buildPassengersHref, buildPaymentHref, type TripSelection } from "@/lib/trip-details";

export function FailureClient({ trainId }: { trainId: string }) {
  const searchParams = useSearchParams();
  const outcome =
    searchParams.get("payment") === "cancelled" ? "cancelled" : "failed";

  const [bookingId, setBookingId] = useState<string | null>(
    () => searchParams.get("bookingId"),
  );
  const [booking, setBooking] = useState<BookingRecord | null>(null);

  // Fall back to the saved selection (same tab) when no bookingId is in URL.
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || bookingId) return;
      try {
        const raw = window.sessionStorage.getItem(PASSENGER_SELECTION_KEY);
        if (!raw) return;
        const selection = JSON.parse(raw) as PassengerSelection;
        if (selection.trainId === trainId && selection.bookingId) {
          setBookingId(selection.bookingId);
        }
      } catch {
        // Storage unavailable; the generic message below still shows.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bookingId, trainId]);

  const loadBooking = useCallback(() => {
    if (!bookingId) return;
    api.bookings
      .get(bookingId)
      .then(setBooking)
      .catch(() => {
        // Summary is a nice-to-have here; the retry actions work regardless.
      });
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const retryHref = booking
    ? buildPaymentHref(trainId, booking._id, {
        origin: booking.origin,
        destination: booking.destination,
        date: booking.date,
        class: booking.classCode,
        passengers: booking.passengers.length,
        coach: booking.coachCode,
        seats: booking.seats
          .map((seat) => seat.split("-").pop() ?? seat)
          .join(","),
        hold: searchParams.get("hold"),
      })
    : null;

  const passengersHref = (() => {
    const fallback: TripSelection = {
      trainId,
      trainName: booking?.trainName ?? "",
      trainNumber: booking?.trainCode ?? "",
      date: booking?.date ?? searchParams.get("date") ?? "",
      origin: booking?.origin ?? searchParams.get("origin") ?? "",
      destination: booking?.destination ?? searchParams.get("destination") ?? "",
      departureTime: booking?.departureTime ?? "",
      arrivalTime: booking?.arrivalTime ?? "",
      classCode: booking?.classCode ?? searchParams.get("class") ?? "",
      className: booking?.className ?? "",
      fare: booking?.farePerSeat ?? 0,
      coachCode: booking?.coachCode ?? searchParams.get("coach") ?? "",
      seats: (booking ? booking.seats.join(",") : (searchParams.get("seats") ?? ""))
        .split(",")
        .map((seat: string) =>
          Number.parseInt(seat.trim().split("-").pop() ?? seat, 10),
        )
        .filter((seat: number) => Number.isFinite(seat) && seat > 0),
      passengers: booking?.passengers.length ?? 1,
      total: booking?.totalAmount ?? 0,
      holdExpiresAt: Number(searchParams.get("hold")) || null,
    };
    return buildPassengersHref(fallback);
  })();

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-4xl pt-4">
        <BookingStepper currentStep={2} />

        <header className="mt-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-red-50 text-red-600">
            <X className="size-7" strokeWidth={2.5} />
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {outcome === "cancelled" ? "Payment cancelled" : "Payment failed"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {outcome === "cancelled"
              ? "You cancelled the payment, so nothing was charged. Your booking is saved and still unpaid."
              : "Your payment didn’t go through, so nothing was charged. Your booking is saved and still unpaid — please try again."}
          </p>
        </header>

        {booking && (
          <section
            aria-label="Booking that was not paid"
            className="mx-auto mt-8 max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Booking ID</dt>
                <dd className="font-mono text-xs font-semibold text-slate-800">
                  {booking._id}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Train</dt>
                <dd className="text-right font-medium text-slate-800">
                  {booking.trainName} · #{booking.trainCode}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Seats</dt>
                <dd className="font-medium text-slate-800">
                  {booking.seats.join(", ")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Amount not paid</dt>
                <dd className="font-bold text-slate-900">
                  {formatBdt(booking.totalAmount)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-700">
                    {booking.status}
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {retryHref && (
            <Link
              href={retryHref}
              className="inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
            >
              <RotateCcw className="size-4" />
              Try payment again
            </Link>
          )}
          <Link
            href={passengersHref}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-rail hover:text-rail"
          >
            <ChevronLeft className="size-4" />
            Back to passengers
          </Link>
        </div>

        <p className="mx-auto mt-6 flex max-w-md items-start justify-center gap-1.5 text-center text-[11px] leading-4 text-slate-400">
          <AlertTriangle className="mt-px size-3.5 shrink-0" />
          If money was deducted but this page shows, it usually settles back
          within a few minutes — check with your bank before paying again.
        </p>
      </Container>
    </div>
  );
}
