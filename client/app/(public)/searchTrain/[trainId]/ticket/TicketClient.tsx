"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  Clock3,
  Download,
  IdCard,
  Info,
  Share2,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { BookingStepper, ETicket } from "@/components/trip";
import { api, type BookingRecord } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PASSENGER_SELECTION_KEY, type PassengerSelection } from "@/lib/passengers";
import { buildPaymentHref } from "@/lib/trip-details";

const TRAVEL_TIPS = [
  {
    icon: Clock3,
    title: "Arrive 30 minutes early",
    text: "Gates close 10 minutes before departure.",
  },
  {
    icon: IdCard,
    title: "Carry your ID",
    text: "NID, passport or birth certificate for each passenger.",
  },
  {
    icon: Info,
    title: "Refund and cancellation",
    text: "See the refund policy for deadlines and charges.",
  },
  {
    icon: Sparkles,
    title: "Need help?",
    text: "Ask RailBondhu AI about platforms, changes or refunds, any time.",
  },
] as const;

function formatMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : mobile;
}

function icsDateTime(date: string, time: string | null): string | null {
  if (!time || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [year, month, day] = date.split("-");
  const [hour, minute] = time.split(":");
  return `${year}${month}${day}T${hour.padStart(2, "0")}${minute}00`;
}

export function TicketClient({ trainId }: { trainId: string }) {
  const searchParams = useSearchParams();

  const [bookingId, setBookingId] = useState<string | null>(
    () => searchParams.get("bookingId"),
  );
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const [fallbackChecked, setFallbackChecked] = useState(false);
  const loadedFor = useRef<string | null>(null);

  // bookingId normally arrives in the URL (gateway success redirect);
  // fall back to the selection saved by the passengers step (same tab).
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
            : "Could not load your ticket. Please try again.",
        );
        setLoading(false);
      });
  }, [bookingId]);

  useEffect(() => {
    if (bookingId && loadedFor.current !== bookingId) loadBooking();
  }, [bookingId, loadBooking]);

  const paymentHref = useMemo(() => {
    if (!booking) return "#";
    return buildPaymentHref(trainId, booking._id, {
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
    });
  }, [booking, trainId, searchParams]);

  const handleDownloadPdf = () => {
    window.print();
  };

  const handleAddToCalendar = () => {
    if (!booking) return;
    const start = icsDateTime(booking.date, booking.departureTime);
    if (!start) return;

    const toMinutes = (time: string | null) => {
      if (!time) return null;
      const match = /^(\d{1,2}):(\d{2})$/.exec(time);
      return match ? Number(match[1]) * 60 + Number(match[2]) : null;
    };
    const departure = toMinutes(booking.departureTime);
    const arrival = toMinutes(booking.arrivalTime);
    let endDate = booking.date;
    if (departure !== null && arrival !== null && arrival <= departure) {
      const next = new Date(`${booking.date}T00:00:00`);
      next.setDate(next.getDate() + 1);
      endDate = next.toISOString().split("T")[0];
    }
    const end = icsDateTime(endDate, booking.arrivalTime) ?? start;

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//RailBondhu//Ticket//EN",
      "BEGIN:VEVENT",
      `UID:${booking.pnr ?? booking._id}@railbondhu`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${booking.trainName} ${booking.origin ?? ""} to ${booking.destination ?? ""}`,
      `DESCRIPTION:PNR ${booking.pnr ?? ""} · Coach ${booking.coachCode} · Seats ${booking.seats.join(", ")}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `railbondhu-ticket-${booking.pnr ?? booking._id}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (!booking) return;
    const shareData = {
      title: `RailBondhu ticket ${booking.pnr ?? ""}`,
      text: `${booking.trainName} · ${booking.date} · PNR ${booking.pnr ?? booking._id}`,
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShared(true);
        window.setTimeout(() => setShared(false), 2000);
      }
    } catch {
      // User dismissed the share sheet, or clipboard is unavailable.
    }
  };

  if (loading && (bookingId || !fallbackChecked)) {
    return (
      <div className="min-h-full bg-paper pb-16" aria-busy="true">
        <Container className="max-w-4xl pt-8">
          <div className="mx-auto h-6 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mx-auto mt-4 h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-8 h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </Container>
      </div>
    );
  }

  if (!bookingId || !booking) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-4xl pt-4">
          <BookingStepper currentStep={3} />
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:mx-auto sm:max-w-lg">
            <AlertTriangle className="mx-auto mb-3 size-8 text-amber-500" />
            <h1 className="font-heading text-lg font-bold text-slate-900">
              {loadError ? "Ticket not loaded" : "No ticket yet"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {loadError ??
                "Your e-ticket appears here once your booking is saved and paid for."}
            </p>
            {loadError && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  loadedFor.current = null;
                  loadBooking();
                }}
                className="mt-5 inline-flex items-center rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
              >
                Try again
              </button>
            )}
          </div>
        </Container>
      </div>
    );
  }

  const confirmed = booking.status === "CONFIRMED" || booking.status === "PAID";

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-4xl pt-4">
        <BookingStepper currentStep={3} />

        <header className="mt-10 text-center">
          <span
            className={cn(
              "mx-auto grid size-14 place-items-center rounded-full",
              confirmed ? "bg-rail/10 text-rail" : "bg-amber-50 text-amber-600",
            )}
          >
            {confirmed ? (
              <Check className="size-7" strokeWidth={2.5} />
            ) : (
              <Clock3 className="size-7" />
            )}
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {confirmed ? "You’re booked" : "Payment pending"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {confirmed ? (
              <>
                Your ticket is confirmed and on its way to +880{" "}
                {formatMobile(booking.contact.mobile)} and{" "}
                {booking.contact.email}.
              </>
            ) : (
              <>
                Your booking is saved but not paid yet. Complete payment to
                get your confirmed e-ticket.
              </>
            )}
          </p>
        </header>

        <ETicket booking={booking} confirmed={confirmed} className="mt-8" />

        {confirmed ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-rail hover:text-rail"
            >
              <Download className="size-4" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handleAddToCalendar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-rail hover:text-rail"
            >
              <CalendarPlus className="size-4" />
              Add to calendar
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-rail hover:text-rail"
            >
              {shared ? (
                <Check className="size-4 text-rail" strokeWidth={3} />
              ) : (
                <Share2 className="size-4" />
              )}
              {shared ? "Link copied" : "Share"}
            </button>
            <Link
              href="/dashboard/passenger/bookings"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
            >
              View in My bookings
            </Link>
          </div>
        ) : (
          <div className="mt-6 text-center">
            <Link
              href={paymentHref}
              className="inline-flex items-center gap-2 rounded-lg bg-rail px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
            >
              Complete payment
            </Link>
          </div>
        )}

        <section aria-label="Before you travel" className="mt-10">
          <h2 className="font-heading text-base font-bold text-slate-900">
            Before you travel
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_TIPS.map((tip) => (
              <div
                key={tip.title}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-rail/10 text-rail">
                  <tip.icon className="size-4" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {tip.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {tip.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      </Container>
    </div>
  );
}
