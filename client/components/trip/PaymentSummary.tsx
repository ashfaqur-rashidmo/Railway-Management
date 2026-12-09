"use client";

import { useState } from "react";
import { Clock3, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt, formatCountdown } from "@/lib/format";
import type { BookingRecord } from "@/lib/api";

type PaymentSummaryProps = {
  booking: BookingRecord;
  holdSecondsRemaining?: number | null;
  /** Whether the Pay button is enabled (booking UNPAID and not submitting). */
  canPay: boolean;
  initiating: boolean;
  onPay: () => void;
  className?: string;
};

/** Sticky payment sidebar: fare breakdown, terms checkbox, Pay button. */
export function PaymentSummary({
  booking,
  holdSecondsRemaining,
  canPay,
  initiating,
  onPay,
  className,
}: PaymentSummaryProps) {
  const [agreed, setAgreed] = useState(true);
  const isUnpaid = booking.status === "UNPAID";
  const disabled = !canPay || !agreed || initiating;

  return (
    <aside
      aria-label="Payment summary"
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-bold text-slate-900">
          Payment summary
        </h2>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide",
            isUnpaid
              ? "bg-amber-50 text-amber-700"
              : "bg-emerald-50 text-emerald-700",
          )}
        >
          {booking.status}
        </span>
      </div>

      <p className="mt-1.5 text-[11px] text-slate-400">
        Booking ID:{" "}
        <span className="font-mono font-semibold text-slate-600">
          {booking._id}
        </span>
      </p>

      {isUnpaid && holdSecondsRemaining != null && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
          <Clock3 className="size-3.5 text-rail" />
          Seats held for{" "}
          <span className="font-bold tabular-nums text-slate-800">
            {formatCountdown(holdSecondsRemaining)}
          </span>
        </p>
      )}

      <dl className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">
            {booking.className} fare × {booking.seats.length}
          </dt>
          <dd className="font-semibold text-slate-800">
            {formatBdt(booking.farePerSeat)} × {booking.seats.length} ={" "}
            {formatBdt(booking.totalAmount)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-400">VAT</dt>
          <dd className="font-medium text-slate-600">Included</dd>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-2.5">
          <dt className="text-sm font-semibold text-slate-900">Total</dt>
          <dd className="text-xl font-bold text-slate-900">
            {formatBdt(booking.totalAmount)}
          </dd>
        </div>
      </dl>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-slate-600">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-[#0b6b50]"
        />
        <span>
          I agree to the{" "}
          <span className="font-medium text-rail underline underline-offset-2">
            Terms of service
          </span>{" "}
          and{" "}
          <span className="font-medium text-rail underline underline-offset-2">
            Refund policy
          </span>
          .
        </span>
      </label>

      <button
        type="button"
        disabled={disabled}
        aria-busy={initiating || undefined}
        onClick={onPay}
        className={cn(
          "mt-4 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
          disabled
            ? "cursor-not-allowed bg-slate-100 text-slate-400"
            : "bg-rail text-white shadow-sm hover:bg-rail-soft",
        )}
      >
        {initiating
          ? "Opening secure payment…"
          : `Pay ${formatBdt(booking.totalAmount)}`}
      </button>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
        <Lock className="size-3.5 shrink-0 text-slate-400" />
        Secured by SSLCommerz
      </p>
      <p className="mt-1.5 text-[10px] font-semibold tracking-wide text-slate-400">
        bKash · NAGAD · VISA · Mastercard · AMEX
      </p>

      <p className="mt-3 text-[11px] leading-4 text-slate-400">
        The button locks after one tap, so you can never pay twice.
      </p>
    </aside>
  );
}
