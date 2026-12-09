import { ArrowRight, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt, formatCountdown, formatJourneyDate } from "@/lib/format";
import type { TrainResult } from "@/lib/train-search-types";

type TripSummaryProps = {
  train: TrainResult;
  classNameLabel: string;
  coachCode: string;
  /** Seat labels, e.g. ["CHA-23", "CHA-24"]. */
  seats: string[];
  fare: number;
  holdSecondsRemaining?: number | null;
  holdExpired?: boolean;
  className?: string;
};

function Row({
  label,
  children,
  muted = false,
}: {
  label: string;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className={cn("text-xs", muted ? "text-slate-400" : "text-slate-500")}>
        {label}
      </dt>
      <dd className="text-right text-xs font-semibold text-slate-800">
        {children}
      </dd>
    </div>
  );
}

/** Sticky "Your trip" sidebar for the passengers/payment steps. */
export function TripSummary({
  train,
  classNameLabel,
  coachCode,
  seats,
  fare,
  holdSecondsRemaining,
  holdExpired = false,
  className,
}: TripSummaryProps) {
  const total = fare * seats.length;

  return (
    <aside
      aria-label="Your trip"
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
        className,
      )}
    >
      <h2 className="font-heading text-sm font-bold text-slate-900">
        Your trip
      </h2>

      {holdExpired ? (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-600">
          <Clock3 className="size-3.5" />
          Seat hold expired — pick your seats again
        </p>
      ) : holdSecondsRemaining != null ? (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
          <Clock3 className="size-3.5 text-rail" />
          Seats held for{" "}
          <span className="font-bold tabular-nums text-slate-800">
            {formatCountdown(holdSecondsRemaining)}
          </span>
        </p>
      ) : null}

      <dl className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
        <Row label="Train">
          {train.trainName} #{train.trainNumber}
        </Row>
        <Row label="Date">{formatJourneyDate(train.date)}</Row>
        <Row label="Route">
          <span className="inline-flex items-center gap-1.5">
            {train.originCode} {train.departureTime}
            <ArrowRight className="size-3.5 text-rail" />
            {train.destinationCode} {train.arrivalTime}
            {train.arrivalDayOffset > 0 && (
              <span className="font-semibold text-amber-600">
                +{train.arrivalDayOffset}
              </span>
            )}
          </span>
        </Row>
        <Row label="Class · coach">
          {classNameLabel} · {coachCode}
        </Row>
        <Row label="Seats">
          <span className="flex flex-wrap justify-end gap-1">
            {seats.map((seat) => (
              <span
                key={seat}
                className="rounded bg-rail/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rail-deep"
              >
                {seat}
              </span>
            ))}
          </span>
        </Row>
        <Row label="Fare × seats" muted>
          <span className="font-medium text-slate-500">
            {formatBdt(fare)} × {seats.length}
          </span>
        </Row>
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-sm font-semibold text-slate-900">Total so far</dt>
          <dd className="text-base font-bold text-slate-900">
            {formatBdt(total)}
          </dd>
        </div>
      </dl>

      <p className="text-[11px] leading-4 text-slate-400">
        Service charge, if any, is shown before you pay.
      </p>
    </aside>
  );
}
