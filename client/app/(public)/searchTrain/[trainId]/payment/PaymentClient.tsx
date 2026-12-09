"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, Lock } from "lucide-react";
import { Container } from "@/components/ui/container";
import { BookingStepper, PaymentSummary } from "@/components/trip";
import { api, type BookingRecord } from "@/lib/api";
import { formatJourneyDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  PASSENGER_SELECTION_KEY,
  type PassengerSelection,
} from "@/lib/passengers";
import {
  buildPassengersHref,
  buildSeatsHref,
  type TripSelection,
} from "@/lib/trip-details";

const PAYMENT_METHODS = [
  { id: "bkash", title: "bKash", description: "Pay from your bKash wallet", mark: "bKash" },
  { id: "nagad", title: "Nagad", description: "Pay from your Nagad wallet", mark: "NAGAD" },
  { id: "card", title: "Card", description: "Credit or debit card", mark: "VISA · AMEX" },
  { id: "netbanking", title: "Net banking", description: "Most Bangladeshi banks", mark: "Bank" },
] as const;

type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];

/** "1712345678" -> "1712-345678" for display after the +880 prefix. */
function formatMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : mobile;
}

export function PaymentClient({ trainId }: { trainId: string }) {
  const searchParams = useSearchParams();

  const query = useMemo(
    () => ({
      origin: searchParams.get("origin"),
      destination: searchParams.get("destination"),
      date: searchParams.get("date"),
      class: searchParams.get("class"),
      passengers: searchParams.get("passengers"),
      coach: searchParams.get("coach"),
      seats: searchParams.get("seats"),
      hold: searchParams.get("hold"),
    }),
    [searchParams],
  );

  const [bookingId, setBookingId] = useState<string | null>(
    () => searchParams.get("bookingId"),
  );
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initiating, setInitiating] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("bkash");
  const [holdSecondsRemaining, setHoldSecondsRemaining] = useState<
    number | null
  >(null);
  const [fallbackChecked, setFallbackChecked] = useState(false);
  const loadedFor = useRef<string | null>(null);

  // The bookingId normally arrives in the URL; fall back to the selection
  // saved by the passengers step (same tab).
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
        if (selection.trainId === trainId && selection.bookingId) {
          setBookingId(selection.bookingId);
        }
      } catch {
        // Storage unavailable; the empty state below will show.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bookingId, trainId]);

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

  // Carry the seat-hold countdown over from the earlier steps (display only).
  useEffect(() => {
    const hold = Number(query.hold);
    if (!Number.isFinite(hold) || hold <= 0) return;
    const tick = () => {
      const remaining = Math.ceil((hold - Date.now()) / 1000);
      setHoldSecondsRemaining(remaining > 0 ? remaining : null);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [query.hold]);

  const passengersHref = useMemo(() => {
    const fallback: TripSelection = {
      trainId,
      trainName: "",
      trainNumber: "",
      date: query.date ?? "",
      origin: query.origin ?? "",
      destination: query.destination ?? "",
      departureTime: "",
      arrivalTime: "",
      classCode: query.class ?? "",
      className: "",
      fare: 0,
      coachCode: query.coach ?? "",
      seats: (query.seats ?? "")
        .split(",")
        .map((seat) => Number.parseInt(seat.trim(), 10))
        .filter((seat) => Number.isFinite(seat) && seat > 0),
      passengers: Number.parseInt(query.passengers ?? "1", 10) || 1,
      total: 0,
      holdExpiresAt: Number(query.hold) || null,
    };
    return buildPassengersHref(fallback);
  }, [trainId, query]);

  const seatsHref = buildSeatsHref(trainId, query);

  // Pay now: ask the server to start an SSLCommerz session for this booking
  // (POST /payment/init { bookingId, paymentMethod }) and go to the gateway
  // URL it returns. The server re-reads the booking (amount, passenger,
  // contact) from the database; SSLCommerz still offers every method on
  // its own page, the chosen one is stored with the booking.
  const handlePay = async () => {
    if (!bookingId || initiating || booking?.status !== "UNPAID") return;
    setInitiating(true);
    setPayError(null);
    try {
      const result = await api.payment.init(bookingId, paymentMethod);
      if (!result.success || !result.url) {
        throw new Error(result.message || "Payment could not be started.");
      }
      window.location.href = result.url;
    } catch (err) {
      setPayError(
        err instanceof Error
          ? err.message
          : "Payment could not be started. Please try again.",
      );
      setInitiating(false);
    }
  };

  if (loading && (bookingId || !fallbackChecked)) {
    return (
      <div className="min-h-full bg-paper pb-16" aria-busy="true">
        <Container className="max-w-6xl pt-5">
          <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 h-10 w-64 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </Container>
      </div>
    );
  }

  if (!bookingId || !booking) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-6xl pt-4">
          <BookingStepper currentStep={2} />
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:mx-auto sm:max-w-lg">
            <AlertTriangle className="mx-auto mb-3 size-8 text-amber-500" />
            <h1 className="font-heading text-lg font-bold text-slate-900">
              {loadError ? "Booking not loaded" : "No booking to pay for"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {loadError ??
                "Save your booking from the passengers step first — then you will be brought here to pay."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link
                href={passengersHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
              >
                <ChevronLeft className="size-4" />
                Back to passengers
              </Link>
              {loadError && (
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    loadedFor.current = null;
                    loadBooking();
                  }}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-rail hover:text-rail"
                >
                  Try again
                </button>
              )}
            </div>
          </div>
        </Container>
      </div>
    );
  }

  const isUnpaid = booking.status === "UNPAID";
  const seatNumbers = booking.seats
    .map((seat) => seat.split("-").pop() ?? seat)
    .join(", ");

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-6xl pt-4">
        <BookingStepper currentStep={2} />

        <Link
          href={passengersHref}
          className="mt-5 inline-flex items-center gap-1 rounded text-sm font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
        >
          <ChevronLeft className="size-4" />
          Back to passengers
        </Link>

        <header className="mt-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Review and pay
          </h1>
        </header>

        {searchParams.get("payment") === "failed" && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            Your payment didn’t go through. Your booking is still saved —
            please try paying again.
          </p>
        )}
        {searchParams.get("payment") === "cancelled" && (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            Payment was cancelled. Your booking is still saved — complete
            payment whenever you are ready.
          </p>
        )}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            <section
              aria-label="Trip and travellers review"
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-heading text-sm font-bold text-slate-900">
                  Trip
                </h2>
                <Link
                  href={seatsHref}
                  className="rounded text-xs font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                >
                  Change seats
                </Link>
              </div>

              <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] text-slate-400">Train</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {booking.trainName} · #{booking.trainCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Date and time</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {formatJourneyDate(booking.date)}
                    {booking.departureTime ? ` · ${booking.departureTime}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Route</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {booking.origin} → {booking.destination}
                    {booking.arrivalTime ? ` · arrives ${booking.arrivalTime}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">
                    Class · coach · seats
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-800">
                    {booking.className} · {booking.coachCode} · {seatNumbers}
                  </dd>
                </div>
              </dl>

              <h3 className="mt-5 border-t border-slate-100 pt-4 text-sm font-bold text-slate-900">
                Passengers
              </h3>
              <ul className="divide-y divide-slate-100">
                {booking.passengers.map((passenger) => (
                  <li
                    key={passenger.seat}
                    className="flex items-center gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {passenger.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {passenger.gender} · {passenger.age}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-rail">
                      {passenger.seat}
                    </span>
                    <Link
                      href={passengersHref}
                      aria-label={`Edit ${passenger.fullName}`}
                      className="shrink-0 rounded text-xs font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                    >
                      Edit
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-3 border-t border-slate-100 pt-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    +880 {formatMobile(booking.contact.mobile)}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {booking.contact.email}
                  </p>
                </div>
                <Link
                  href={passengersHref}
                  aria-label="Edit contact details"
                  className="shrink-0 rounded text-xs font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                >
                  Edit
                </Link>
              </div>
            </section>

            {payError && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                Payment could not be started: {payError}
              </p>
            )}

            {!isUnpaid && (
              <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                This booking is {booking.status.toLowerCase()} — there is
                nothing left to pay.
              </p>
            )}

            <section
              aria-label="Choose how to pay"
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <h2 className="font-heading text-sm font-bold text-slate-900">
                How would you like to pay?
              </h2>
              <div
                role="radiogroup"
                aria-label="Payment method"
                className="mt-3 space-y-2"
              >
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(method.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
                        selected
                          ? "border-rail bg-rail/5 shadow-[inset_0_0_0_1px_var(--color-rail)]"
                          : "border-slate-200 bg-white hover:border-rail/50 hover:bg-slate-50",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full border",
                          selected ? "border-rail" : "border-slate-300",
                        )}
                      >
                        {selected && (
                          <span className="size-2.5 rounded-full bg-rail" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">
                          {method.title}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {method.description}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] font-bold tracking-wide text-slate-400">
                        {method.mark}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-[11px] leading-4 text-slate-500">
                <Lock className="mt-px size-3.5 shrink-0 text-slate-400" />
                You’ll finish on SSLCommerz’s secure page and come straight
                back. RailBondhu never sees your PIN or card number.
              </p>
            </section>
          </div>

          <PaymentSummary
            className="lg:sticky lg:top-24"
            booking={booking}
            holdSecondsRemaining={isUnpaid ? holdSecondsRemaining : null}
            canPay={isUnpaid}
            initiating={initiating}
            onPay={() => void handlePay()}
          />
        </div>
      </Container>
    </div>
  );
}
