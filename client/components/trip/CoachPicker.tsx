import { cn } from "@/lib/utils";
import type { Coach } from "@/lib/trip-details";

type CoachPickerProps = {
  coaches: Coach[];
  selectedCode: string;
  onSelect: (code: string) => void;
  className?: string;
};

/** Pills for the coaches inside the chosen class ("38 free" / "Full"). */
export function CoachPicker({
  coaches,
  selectedCode,
  onSelect,
  className,
}: CoachPickerProps) {
  return (
    <section aria-label="Choose a coach" className={className}>
      <h2 className="font-heading text-base font-bold text-slate-900">
        Choose a coach
      </h2>
      <div
        role="radiogroup"
        aria-label="Coach"
        className="mt-3 flex flex-wrap gap-2"
      >
        {coaches.map((coach) => {
          const full = coach.freeSeats <= 0;
          const selected = coach.code === selectedCode && !full;
          return (
            <button
              key={coach.code}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={full}
              onClick={() => onSelect(coach.code)}
              className={cn(
                "min-w-20 rounded-xl border px-3.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
                full
                  ? "cursor-not-allowed border-slate-100 bg-slate-50"
                  : selected
                    ? "border-rail bg-rail/5 shadow-[inset_0_0_0_1px_var(--color-rail)]"
                    : "border-slate-200 bg-white hover:border-rail/50 hover:bg-slate-50",
              )}
            >
              <span
                className={cn(
                  "block text-xs font-bold",
                  full ? "text-slate-400" : "text-slate-800",
                )}
              >
                {coach.code}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-[11px]",
                  full ? "text-slate-400" : "text-slate-500",
                )}
              >
                {full ? "Full" : `${coach.freeSeats} free`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
