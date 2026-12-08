import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt } from "@/lib/format";
import type { TrainClassAvailability } from "@/lib/train-search-types";

type ClassPickerProps = {
  classes: TrainClassAvailability[];
  selectedCode: string;
  onSelect: (code: string) => void;
  className?: string;
};

/** Fare-class cards for the selected journey. Sold-out classes are disabled. */
export function ClassPicker({
  classes,
  selectedCode,
  onSelect,
  className,
}: ClassPickerProps) {
  return (
    <section aria-label="Choose a class" className={className}>
      <h2 className="font-heading text-base font-bold text-slate-900">
        Choose a class
      </h2>
      <div
        role="radiogroup"
        aria-label="Travel class"
        className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4"
      >
        {classes.map((trainClass) => {
          const soldOut = trainClass.availableSeats <= 0;
          const selected = trainClass.code === selectedCode && !soldOut;
          return (
            <button
              key={trainClass.code}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={soldOut}
              onClick={() => onSelect(trainClass.code)}
              className={cn(
                "relative rounded-xl border px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
                soldOut
                  ? "cursor-not-allowed border-slate-100 bg-slate-50"
                  : selected
                    ? "border-rail bg-rail/5 shadow-[inset_0_0_0_1px_var(--color-rail)]"
                    : "border-slate-200 bg-white hover:border-rail/50 hover:bg-slate-50",
              )}
            >
              <span
                className={cn(
                  "block truncate text-xs font-medium",
                  soldOut ? "text-slate-400" : "text-slate-600",
                )}
              >
                {trainClass.name}
              </span>
              <span
                className={cn(
                  "mt-1 block text-base font-bold",
                  soldOut ? "text-slate-400" : "text-slate-900",
                )}
              >
                {formatBdt(trainClass.fare)}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[11px]",
                  soldOut
                    ? "font-semibold text-slate-400"
                    : trainClass.availableSeats <= 5
                      ? "font-semibold text-amber-600"
                      : "text-slate-500",
                )}
              >
                {soldOut
                  ? "Sold out"
                  : `${trainClass.availableSeats} of ${trainClass.capacity} left`}
              </span>
              {selected && (
                <span className="absolute right-2.5 top-2.5 grid size-4 place-items-center rounded-full bg-rail text-white">
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
