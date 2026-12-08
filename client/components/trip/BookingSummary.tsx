import { ArrowRight, Clock3, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt, formatCountdown } from "@/lib/format";
import {
  MAX_PASSENGERS,
  seatLabel,
  type Coach,
} from "@/lib/trip-details";
import type { TrainClassAvailability } from "@/lib/train-search-types";

type BookingSummaryProps = {
  trainClass?: TrainClassAvailability;
  coach?: Coach;
  selectedSeats: number[];
  passengerCount: number;
  onPassengerCountChange: (count: number) => void;
  /** Seconds left on the seat hold, shown while seats are picked. */
  holdSecondsRemaining?: number | null;
  canContinue: boolean;
  continueHint?: string;
  onContinue: () => void;
  saved?: boolean;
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

/** Sticky "Your booking" sidebar: passengers, picks and the fare total. */
export function BookingSummary({
  trainClass,
  coach,
  selectedSeats,
  passengerCount,
  onPassengerCountChange,
  holdSecondsRemaining,
  canContinue,
  continueHint,
  onContinue,
  saved = false,
  className,
}: BookingSummaryProps) {
  const fare = trainClass?.fare ?? 0;
  const seatCount = selectedSeats.length;
  const total = fare * seatCount;

  return (
    <aside
      aria-label="Your booking"
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-5 shadow-sm",
        className,
      )}
    >
      <h2 className="font-heading text-sm font-bold text-slate-900">
        Your booking
      </h2>

      {holdSecondsRemaining != null && seatCount > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-500">
          <Clock3 className="size-3.5 text-rail" />
          Seats held for{" "}
          <span className="font-bold tabular-nums text-slate-800">
            {formatCountdown(holdSecondsRemaining)}
          </span>
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">Passengers</p>
          <p className="text-[11px] text-slate-400">
            Up to {MAX_PASSENGERS} per booking
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Remove a passenger"
            disabled={passengerCount <= 1}
            onClick={() => onPassengerCountChange(passengerCount - 1)}
            className="grid size-8 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="size-3.5" />
          </button>
          <span
            aria-live="polite"
            aria-label={`${passengerCount} passengers`}
            className="min-w-4 text-center text-sm font-bold tabular-nums text-slate-900"
          >
            {passengerCount}
          </span>
          <button
            type="button"
            aria-label="Add a passenger"
            disabled={passengerCount >= MAX_PASSENGERS}
            onClick={() => onPassengerCountChange(passengerCount + 1)}
            className="grid size-8 place-items-center rounded-full border border-slate-200 text-slate-600 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
        <Row label="Class">{trainClass?.name ?? "—"}</Row>
        <Row label="Coach">{coach ? coach.code : "—"}</Row>
        <Row label="Seats">
          {seatCount > 0 && coach ? (
            <span className="flex flex-wrap justify-end gap-1">
              {selectedSeats.map((seatNumber) => (
                <span
                  key={seatNumber}
                  className="rounded bg-rail/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-rail-deep"
                >
                  {seatLabel(coach.code, seatNumber)}
                </span>
              ))}
            </span>
          ) : (
            <span className="font-medium text-slate-400">None picked yet</span>
          )}
        </Row>
        <Row label="Fare × seats" muted>
          <span className="font-medium text-slate-500">
            {formatBdt(fare)} × {seatCount}
          </span>
        </Row>
        <div className="flex items-center justify-between gap-3 py-2">
          <dt className="text-sm font-semibold text-slate-900">Total</dt>
          <dd className="text-base font-bold text-slate-900">
            {formatBdt(total)}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        disabled={!canContinue}
        onClick={onContinue}
        className={cn(
          "mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
          canContinue
            ? "bg-rail text-white shadow-sm hover:bg-rail-soft"
            : "cursor-not-allowed bg-slate-100 text-slate-400",
        )}
      >
        Continue to passengers
        <ArrowRight className="size-4" />
      </button>

      {continueHint && !canContinue && (
        <p className="mt-2 text-center text-[11px] text-slate-400">
          {continueHint}
        </p>
      )}
      {saved && (
        <p className="mt-2 text-center text-[11px] font-medium text-rail">
          Selection saved. Passenger details are the next step.
        </p>
      )}

      <p className="mt-3 text-[11px] leading-4 text-slate-400">
        Seats follow passengers: pick a {passengerCount + 1}
        {passengerCount + 1 === 2 ? "nd" : passengerCount + 1 === 3 ? "rd" : "th"}{" "}
        seat and we add a passenger. The limit is {MAX_PASSENGERS}.
      </p>
    </aside>
  );
}
