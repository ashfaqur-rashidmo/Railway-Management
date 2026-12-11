"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt, formatJourneyDate } from "@/lib/format";
import type { BookingRecord } from "@/lib/api";

function parseMinutes(time: string | null): number | null {
  if (!time) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** "8h 50m" from departure/arrival ("HH:MM"), wrapping past midnight. */
function journeyDuration(booking: BookingRecord): string | null {
  const departure = parseMinutes(booking.departureTime);
  const arrival = parseMinutes(booking.arrivalTime);
  if (departure === null || arrival === null) return null;
  const minutes = (arrival - departure + 24 * 60) % (24 * 60);
  if (minutes === 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

function isNextDay(booking: BookingRecord): boolean {
  const departure = parseMinutes(booking.departureTime);
  const arrival = parseMinutes(booking.arrivalTime);
  return departure !== null && arrival !== null && arrival <= departure;
}

function formatBookedAt(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${day}, ${time}`;
}

function pseudoQrCells(seed: string, size: number): { x: number; y: number }[] {
  let state = 2166136261;
  for (const char of seed) {
    state ^= char.codePointAt(0) ?? 0;
    state = Math.imul(state, 16777619);
  }
  const next = () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };

  const inFinder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const finderOn = (x: number, y: number) => {
    const fx = x >= size - 7 ? x - (size - 7) : x;
    const fy = y >= size - 7 ? y - (size - 7) : y;
    const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3));
    return ring === 3 || ring <= 1;
  };

  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (inFinder(x, y)) {
        if (finderOn(x, y)) cells.push({ x, y });
      } else if (next() > 0.52) {
        cells.push({ x, y });
      }
    }
  }
  return cells;
}

/** Deterministic QR-style pattern seeded by the PNR (visual placeholder). */
function PseudoQr({ seed }: { seed: string }) {
  const size = 25;
  const cells = pseudoQrCells(seed, size);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="size-36"
      role="img"
      aria-label={`QR pattern for PNR ${seed}`}
    >
      <rect width={size} height={size} fill="#ffffff" />
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={1}
          height={1}
          fill="#0f172a"
        />
      ))}
    </svg>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[11px] text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  );
}

type ETicketProps = {
  booking: BookingRecord;
  confirmed: boolean;
  className?: string;
};

/** Printable e-ticket card with the PNR stub, as shown after payment. */
export function ETicket({ booking, confirmed, className }: ETicketProps) {
  const [copied, setCopied] = useState(false);
  const pnr = booking.pnr ?? "—";
  const duration = journeyDuration(booking);
  const seatNumbers = booking.seats
    .map((seat) => seat.split("-").pop() ?? seat)
    .join(", ");

  const handleCopy = async () => {
    if (!booking.pnr) return;
    try {
      await navigator.clipboard.writeText(booking.pnr);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable; the PNR is visible to read/copy manually.
    }
  };

  return (
    <article
      aria-label="E-ticket"
      className={cn(
        "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm",
        className,
      )}
    >
      <div className="grid sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <span className="grid size-5 place-items-center rounded bg-rail text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
              RailBondhu e-ticket
            </p>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                confirmed
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700",
              )}
            >
              <Check className="size-3" strokeWidth={3} />
              {confirmed ? "Confirmed" : booking.status}
            </span>
          </div>

          <div className="mt-5 flex items-start gap-3 sm:gap-5">
            <div className="min-w-0 flex-1">
              <p className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {booking.departureTime ?? "—"}
              </p>
              <p className="mt-0.5 text-xs leading-tight text-slate-500">
                {booking.origin ?? "Departure"}
              </p>
            </div>
            <div className="flex min-w-0 flex-[1.2] flex-col items-center pt-2">
              {duration && (
                <span className="text-[11px] font-medium text-slate-400">
                  {duration} · Direct
                </span>
              )}
              <div className="mt-1.5 flex w-full items-center gap-1.5">
                <span className="size-1.5 shrink-0 rounded-full bg-rail" />
                <span className="h-px flex-1 bg-slate-200" />
                <span className="size-1.5 shrink-0 rounded-full bg-rail" />
              </div>
            </div>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {booking.arrivalTime ?? "—"}
              </p>
              <p className="mt-0.5 text-xs leading-tight text-slate-500">
                {booking.destination ?? "Arrival"}
                {isNextDay(booking) && (
                  <span className="font-semibold text-amber-600"> · next day</span>
                )}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
            <Detail label="Train">
              {booking.trainName} #{booking.trainCode}
            </Detail>
            <Detail label="Date">{formatJourneyDate(booking.date)}</Detail>
            <Detail label="Class">{booking.className}</Detail>
            <Detail label="Coach">{booking.coachCode}</Detail>
            <Detail label="Seats">{seatNumbers}</Detail>
            <Detail label="Total paid">
              {confirmed ? formatBdt(booking.totalAmount) : "—"}
            </Detail>
            <Detail label="Paid with">{confirmed ? booking.paidWith ?? "SSLCommerz" : "—"}</Detail>
            <Detail label="Booked">{formatBookedAt(booking.paidAt ?? booking.createdAt)}</Detail>
          </dl>

          <div className="mt-5 border-t border-slate-100 pt-3">
            <p className="text-[11px] text-slate-400">Passengers</p>
            <ul className="mt-1 space-y-0.5">
              {booking.passengers.map((passenger) => (
                <li key={passenger.seat} className="text-sm text-slate-700">
                  <span className="font-medium">{passenger.fullName}</span>
                  <span className="text-slate-400">
                    {" · "}
                    {passenger.gender === "Female"
                      ? "F"
                      : passenger.gender === "Male"
                        ? "M"
                        : "O"}
                    {" · "}
                    {passenger.age}
                    {" · "}
                    {passenger.seat}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-2 border-t border-dashed border-slate-200 px-5 py-6 text-center sm:border-l sm:border-t-0">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400">
            PNR
          </p>
          <p className="font-mono text-2xl font-bold tracking-[0.2em] text-slate-900">
            {pnr}
          </p>
          {booking.pnr && (
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-rail hover:text-rail"
            >
              {copied ? (
                <Check className="size-3 text-rail" strokeWidth={3} />
              ) : (
                <Copy className="size-3" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          )}
          {booking.pnr ? (
            <PseudoQr seed={booking.pnr} />
          ) : (
            <p className="text-xs text-slate-400">
              Your PNR appears here once payment succeeds.
            </p>
          )}
          <p className="text-[11px] text-slate-400">
            Show at the gate with your ID
          </p>
        </div>
      </div>
    </article>
  );
}
