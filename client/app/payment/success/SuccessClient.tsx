"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Clock3, RefreshCw } from "lucide-react";
import { Container } from "@/components/ui/container";
import { BookingStepper } from "@/components/trip";
import { api, type BookingRecord } from "@/lib/api";
import { PASSENGER_SELECTION_KEY, type PassengerSelection } from "@/lib/passengers";
import { buildPaymentHref } from "@/lib/trip-details";

/**
 * Landing page the server redirects to after the SSLCommerz success
 * callback (http://localhost:3000/payment/success?bookingId=...).
 * The booking is already CONFIRMED in the database by then — this page
 * verifies that and forwards to the ticket. If the IPN hasn’t landed yet
 * (still UNPAID), it shows a pending state with a retry instead of 404.
 */
export function SuccessClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [bookingId, setBookingId] = useState<string | null>(
    () => searchParams.get("bookingId"),
  );
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fallbackChecked, setFallbackChecked] = useState(false);
  const loadedFor = useRef<string | null>(null);

  // bookingId normally arrives in the URL; fall back to the saved selection.
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setFallbackChecked(true);
      if (bookingId) return;
      try {
        const raw = window.sessionStorage.getItem(PASSENGER_SELECTION_KEY);
        if (!raw) return;
        const selection = JSON.parse(raw) as PassengerSelection;
        if (selection.bookingId) setBookingId(selection.bookingId);
      } catch {
        // Storage unavailable; the not-found state below will show.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const loadBooking = useCallback(() => {
    if (!bookingId) return;
    loadedFor.current = bookingId;
    api.bookings
      .get(bookingId)
      .then((loaded) => {
        setBooking(loaded);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setBooking(null);
        setLoadError(
          err instanceof Error
            ? err.message
            : "Could not load your booking. Please try again.",
        );
        setLoading(false);
      });
  }, [bookingId]);

  useEffect(() => {
    if (bookingId && loadedFor.current !== bookingId) loadBooking();
  }, [bookingId, loadBooking]);

  // Confirmed in the database (by the success callback / IPN): go to ticket.
  useEffect(() => {
    if (booking && (booking.status === "CONFIRMED" || booking.status === "PAID")) {
      router.replace(
        `/searchTrain/${booking.trainId}/ticket?bookingId=${booking._id}`,
      );
    }
  }, [booking, router]);

  if (loading && (bookingId || !fallbackChecked)) {
    return (
      <div className="min-h-full bg-paper pb-16" aria-busy="true">
        <Container className="max-w-4xl pt-4">
          <BookingStepper currentStep={3} />
          <div className="mx-auto mt-12 max-w-md text-center">
            <div className="mx-auto h-14 w-14 animate-pulse rounded-full bg-slate-200" />
            <div className="mx-auto mt-4 h-8 w-64 max-w-full animate-pulse rounded bg-slate-200" />
            <div className="mx-auto mt-3 h-4 w-48 animate-pulse rounded bg-slate-200" />
          </div>
        </Container>
      </div>
    );
  }

  if (!bookingId || loadError || !booking) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-4xl pt-4">
          <BookingStepper currentStep={3} />
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:mx-auto sm:max-w-lg">
            <AlertTriangle className="mx-auto mb-3 size-8 text-amber-500" />
            <h1 className="font-heading text-lg font-bold text-slate-900">
              We couldn’t find your booking
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {loadError ??
                "This success page opens right after payment. Start from a booking and you will be brought here automatically."}
            </p>
            <Link
              href="/searchTrain"
              className="mt-5 inline-flex items-center rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
            >
              Search trains
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  // Still UNPAID: the IPN confirmation may not have landed yet.
  const paymentHref = buildPaymentHref(booking.trainId, booking._id, {
    origin: booking.origin,
    destination: booking.destination,
    date: booking.date,
    class: booking.classCode,
    passengers: booking.passengers.length,
    coach: booking.coachCode,
    seats: booking.seats.map((seat) => seat.split("-").pop() ?? seat).join(","),
  });

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-4xl pt-4">
        <BookingStepper currentStep={3} />
        <div className="mx-auto mt-10 max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-600">
            <Clock3 className="size-7" />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold tracking-tight text-slate-900">
            Confirming your payment…
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            The gateway has sent you back, but we haven’t received the final
            confirmation for booking{" "}
            <span className="font-mono font-semibold text-slate-700">
              {booking._id}
            </span>{" "}
            yet. It usually takes a few seconds.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadedFor.current = null;
                loadBooking();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
            >
              <RefreshCw className="size-4" />
              Check again
            </button>
            <Link
              href={paymentHref}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-rail hover:text-rail"
            >
              Back to payment
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
