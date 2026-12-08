import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const BOOKING_STEPS = ["Seats", "Passengers", "Payment", "Ticket"] as const;

type BookingStepperProps = {
  /** Index of the active step (0 = Seats). */
  currentStep?: number;
  className?: string;
};

/** Progress through the booking flow, shown at the top of trip details. */
export function BookingStepper({
  currentStep = 0,
  className,
}: BookingStepperProps) {
  return (
    <ol
      aria-label="Booking progress"
      className={cn(
        "flex items-center gap-x-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-x-2",
        className,
      )}
    >
      {BOOKING_STEPS.map((step, index) => {
        const isActive = index === currentStep;
        const isComplete = index < currentStep;
        return (
          <li key={step} className="flex shrink-0 items-center gap-1.5">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  "h-px w-2.5 sm:w-10",
                  isComplete || isActive ? "bg-rail" : "bg-slate-200",
                )}
              />
            )}
            <span
              aria-current={isActive ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] font-semibold sm:text-xs",
                isActive ? "text-rail-deep" : "text-slate-400",
              )}
            >
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-full border text-[10px] font-bold",
                  isActive
                    ? "border-rail bg-rail text-white"
                    : isComplete
                      ? "border-rail bg-rail/10 text-rail"
                      : "border-slate-300 bg-white text-slate-400",
                )}
              >
                {isComplete ? <Check className="size-3" strokeWidth={3} /> : index + 1}
              </span>
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
