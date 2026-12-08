import { ArrowRight } from "lucide-react";
import type { TrainResult } from "@/lib/train-search-types";

type JourneySummaryProps = {
  train: TrainResult;
  className?: string;
};

function stationCode(train: TrainResult, side: "origin" | "destination"): string {
  const code = side === "origin" ? train.originCode : train.destinationCode;
  if (code) return code;
  const name = side === "origin" ? train.origin : train.destination;
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/** Departure → arrival summary card under the train name. */
export function JourneySummary({ train, className }: JourneySummaryProps) {
  return (
    <section
      aria-label="Journey summary"
      className={className}
    >
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-slate-400">
              {stationCode(train, "origin")}
            </p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
              {train.departureTime}
            </p>
            <p className="text-xs leading-tight text-slate-500">{train.origin}</p>
          </div>

          <div className="flex min-w-0 flex-[1.4] flex-col items-center">
            <span className="text-[11px] font-medium text-slate-400">
              {train.duration} · Direct
            </span>
            <div className="mt-1.5 flex w-full items-center gap-1.5">
              <span className="size-1.5 shrink-0 rounded-full bg-rail" />
              <span className="h-px flex-1 bg-slate-200" />
              <ArrowRight className="size-3.5 shrink-0 text-rail" />
            </div>
          </div>

          <div className="min-w-0 flex-1 text-right">
            <p className="text-[11px] font-semibold tracking-wide text-slate-400">
              {stationCode(train, "destination")}
            </p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
              {train.arrivalTime}
              {train.arrivalDayOffset > 0 && (
                <span className="ml-1.5 whitespace-nowrap align-top text-[10px] font-semibold text-amber-600">
                  +{train.arrivalDayOffset} day
                  {train.arrivalDayOffset === 1 ? "" : "s"}
                </span>
              )}
            </p>
            <p className="text-xs leading-tight text-slate-500">{train.destination}</p>
          </div>
        </div>

        <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
          Departs {train.origin} · Arrives {train.destination}
          {train.amenities.length > 0 && (
            <span className="text-slate-400">
              {" · "}
              {train.amenities.join(" · ")}
            </span>
          )}
        </p>
      </div>
    </section>
  );
}
