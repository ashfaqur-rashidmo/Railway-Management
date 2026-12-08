"use client";

import { useRef, type KeyboardEvent } from "react";
import { ArrowLeft, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Coach, CoachSeat, SeatStatus } from "@/lib/trip-details";

const SEATS_PER_BAY = 4;

type SeatMapProps = {
  coach: Coach;
  /** Display name of the selected travel class, e.g. "Snigdha". */
  classNameLabel: string;
  selectedSeats: number[];
  onToggleSeat: (seatNumber: number) => void;
  className?: string;
};

const LEGEND: { status: SeatStatus | "selected"; label: string }[] = [
  { status: "available", label: "Available" },
  { status: "selected", label: "Your seat" },
  { status: "booked", label: "Booked" },
  { status: "held", label: "Held by someone" },
  { status: "ladies", label: "Not available (ladies-only)" },
];

const seatStyles: Record<SeatStatus | "selected", string> = {
  selected: "border-rail bg-rail font-bold text-white",
  available:
    "border-slate-300 bg-white text-slate-700 hover:border-rail hover:text-rail",
  booked: "cursor-not-allowed border-transparent bg-slate-200/80 text-slate-400",
  held: "cursor-not-allowed border-dashed border-amber-300 bg-amber-50 text-amber-600",
  ladies:
    "cursor-not-allowed border border-dotted border-slate-300 bg-white text-slate-400",
};

const legendSwatches: Record<SeatStatus | "selected", string> = {
  selected: "grid place-items-center bg-rail text-[8px] font-bold text-white",
  available: "border border-slate-300 bg-white",
  booked: "bg-slate-200",
  held: "border border-dashed border-amber-300 bg-amber-50",
  ladies: "border border-dotted border-slate-300 bg-slate-50",
};

function seatRow(seat: CoachSeat): number {
  return (seat.number - 1) % SEATS_PER_BAY;
}

function seatBay(seat: CoachSeat): number {
  return Math.floor((seat.number - 1) / SEATS_PER_BAY);
}

type SeatButtonProps = {
  seat?: CoachSeat;
  selected: boolean;
  onToggleSeat: (seatNumber: number) => void;
};

function SeatButton({ seat, selected, onToggleSeat }: SeatButtonProps) {
  if (!seat) {
    return <span aria-hidden="true" className="block size-9 sm:size-10" />;
  }

  const effectiveStatus: SeatStatus | "selected" = selected
    ? "selected"
    : seat.status;
  const selectable = effectiveStatus === "available" || selected;
  const statusText =
    effectiveStatus === "selected"
      ? "your seat"
      : effectiveStatus === "held"
        ? "held by someone else"
        : effectiveStatus === "ladies"
          ? "not available, ladies-only"
          : effectiveStatus;

  return (
    <button
      type="button"
      data-seat-bay={seatBay(seat)}
      data-seat-row={seatRow(seat)}
      disabled={!selectable}
      aria-pressed={selected || undefined}
      aria-label={`Seat ${seat.number}, ${seat.position}, ${statusText}`}
      title={`Seat ${seat.number}`}
      onClick={() => onToggleSeat(seat.number)}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg border text-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rail sm:size-10",
        seatStyles[effectiveStatus],
      )}
    >
      {seat.number}
    </button>
  );
}

function EndLabel({ top, bottom }: { top: string; bottom: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex w-8 shrink-0 flex-col items-center justify-between py-3 text-[10px] font-medium text-slate-400"
    >
      <span className="text-center leading-tight">{top}</span>
      <span className="text-center leading-tight">{bottom}</span>
    </div>
  );
}

/** Interactive 2 + 2 coach seat map for the selected coach. */
export function SeatMap({
  coach,
  classNameLabel,
  selectedSeats,
  onToggleSeat,
  className,
}: SeatMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const bayCount = Math.max(1, Math.ceil(coach.seatCount / SEATS_PER_BAY));
  const selected = new Set(selectedSeats);

  const seatAt = (bay: number, row: number) =>
    coach.seats[bay * SEATS_PER_BAY + row];

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;
    if (
      key !== "ArrowLeft" &&
      key !== "ArrowRight" &&
      key !== "ArrowUp" &&
      key !== "ArrowDown"
    ) {
      return;
    }
    const current = event.target as HTMLElement;
    const bay = Number(current.dataset.seatBay);
    const row = Number(current.dataset.seatRow);
    if (!Number.isFinite(bay) || !Number.isFinite(row)) return;

    event.preventDefault();
    const buttons = Array.from(
      mapRef.current?.querySelectorAll<HTMLButtonElement>("[data-seat-bay]") ??
        [],
    ).filter((button) => !button.disabled);

    let nextBay = bay;
    let nextRow = row;
    // Step in the pressed direction until an enabled seat is found.
    for (let step = 0; step < bayCount + SEATS_PER_BAY; step += 1) {
      if (key === "ArrowRight") nextBay += 1;
      if (key === "ArrowLeft") nextBay -= 1;
      if (key === "ArrowDown") nextRow += 1;
      if (key === "ArrowUp") nextRow -= 1;
      if (nextBay < 0 || nextBay >= bayCount || nextRow < 0 || nextRow >= SEATS_PER_BAY) {
        return;
      }
      const target = buttons.find(
        (button) =>
          Number(button.dataset.seatBay) === nextBay &&
          Number(button.dataset.seatRow) === nextRow,
      );
      if (target) {
        target.focus();
        return;
      }
    }
  };

  return (
    <section
      aria-label={`Seat map, coach ${coach.code}`}
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-sm font-bold text-slate-900">
            Coach {coach.code} · {classNameLabel}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            2 + 2 seating · {coach.seatCount} seats · {coach.freeSeats} free
          </p>
        </div>
        <p className="inline-flex items-center gap-1 text-[11px] font-medium text-rail">
          <ArrowLeft className="size-3.5" />
          Direction of travel · front of train
        </p>
      </div>

      <ul
        aria-label="Seat legend"
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5"
      >
        {LEGEND.map((item) => (
          <li
            key={item.status}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate-500"
          >
            <span
              aria-hidden="true"
              className={cn("size-4 rounded", legendSwatches[item.status])}
            >
              {item.status === "selected" ? "✓" : null}
            </span>
            {item.label}
          </li>
        ))}
      </ul>

      {coach.seatCount === 0 ? (
        <p className="mt-6 rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          This coach has no seats.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto pb-1">
          <div
            ref={mapRef}
            onKeyDown={handleKeyDown}
            role="group"
            aria-label={`Seats in coach ${coach.code}`}
            style={{ minWidth: `${bayCount * 44 + 72}px` }}
            className="mx-auto w-fit"
          >
            <p className="pb-1 pl-10 text-[10px] font-medium text-slate-400">
              Window
            </p>
            <div className="flex items-stretch gap-1 rounded-[1.75rem] border border-slate-300 bg-slate-50/60 px-2 py-3">
              <EndLabel top="Door" bottom="WC" />
              <div className="flex-1">
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className={cn("flex justify-between", row === 2 && "mt-3")}
                  >
                    {Array.from({ length: bayCount }, (_, bay) => {
                      const seat = seatAt(bay, row);
                      return (
                        <SeatButton
                          key={`${bay}-${row}`}
                          seat={seat}
                          selected={seat ? selected.has(seat.number) : false}
                          onToggleSeat={onToggleSeat}
                        />
                      );
                    })}
                  </div>
                ))}
                <div
                  aria-hidden="true"
                  className="mt-1.5 flex justify-between"
                >
                  {Array.from({ length: bayCount }, (_, bay) => (
                    <span
                      key={bay}
                      className="w-9 text-center text-[10px] text-slate-400 sm:w-10"
                    >
                      {bay + 1}
                    </span>
                  ))}
                </div>
              </div>
              <EndLabel top="WC" bottom="Door" />
            </div>
            <p className="pt-1 pl-10 text-[10px] font-medium text-slate-400">
              Window
            </p>
          </div>
        </div>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-4 text-slate-400">
        <Info className="mt-px size-3.5 shrink-0" />
        Keyboard: arrow keys move between seats, Space selects. Screen readers
        hear “Seat 23, window, available”.
      </p>
    </section>
  );
}
