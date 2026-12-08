"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBdt } from "@/lib/format";
import { buildTripHref } from "@/lib/trip-details";
import type { TrainResult } from "@/lib/train-search-types";

const statusStyles: Record<
  TrainResult["status"],
  { bg: string; text: string; dot: string }
> = {
  Available: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
  },
  Limited: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  "Sold out": {
    bg: "bg-slate-100",
    text: "text-slate-500",
    dot: "bg-slate-400",
  },
};

type TrainResultCardProps = {
  train: TrainResult;
  /** Travellers from the search, carried into the trip-details page. */
  passengers?: number;
  className?: string;
};

export function TrainResultCard({
  train,
  passengers = 1,
  className,
}: TrainResultCardProps) {
  const firstAvailable =
    train.classes.find((trainClass) => trainClass.availableSeats > 0) ??
    train.classes[0];
  const [selectedCode, setSelectedCode] = useState(firstAvailable?.code ?? "");
  const selectedClass = train.classes.find(
    (trainClass) => trainClass.code === selectedCode,
  );
  const status = statusStyles[train.status] ?? statusStyles.Available;
  const isSoldOut = train.classes.every(
    (trainClass) => trainClass.availableSeats <= 0,
  );

  const limitedClass = train.classes.find(
    (trainClass) =>
      trainClass.availableSeats > 0 && trainClass.availableSeats <= 5,
  );

  const tripHref = selectedClass
    ? buildTripHref(train, selectedClass.code, passengers)
    : null;

  return (
    <article
      className={cn(
        "group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-rail/40 sm:p-5",
        isSoldOut && "opacity-90",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-heading text-base font-bold text-slate-900">
            {tripHref && !isSoldOut ? (
              <Link
                href={tripHref}
                className="rounded transition hover:text-rail focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
              >
                {train.trainName}
              </Link>
            ) : (
              train.trainName
            )}
          </h3>
          <span className="font-mono text-[11px] font-medium text-slate-400">
            {train.trainNumber}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold",
              status.bg,
              status.text,
            )}
          >
            <span className={cn("size-1.5 rounded-full", status.dot)} />
            {train.status}
          </span>
        </div>
        {train.amenities.length > 0 && (
          <span className="text-[11px] text-slate-400">
            {train.amenities.join(" · ")}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3 sm:gap-5">
        <div className="min-w-[84px]">
          <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            {train.departureTime}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {train.origin}
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center">
          <span className="text-[11px] font-medium text-slate-400">
            {train.duration}
          </span>
          <div className="mt-1 flex w-full items-center gap-1.5">
            <span className="size-1.5 shrink-0 rounded-full bg-rail" />
            <span className="h-px flex-1 bg-slate-200" />
            <ArrowRight className="size-3.5 shrink-0 text-rail" />
          </div>
          <span className="mt-1 text-[10px] text-slate-400">
            {isSoldOut ? "Sold out" : "Direct"}
          </span>
        </div>

        <div className="min-w-[84px] text-right">
          <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
            {train.arrivalTime}
            {train.arrivalDayOffset > 0 && (
              <span className="ml-1 align-top text-[10px] font-semibold text-amber-600">
                +{train.arrivalDayOffset}d
              </span>
            )}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {train.destination}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
          {train.classes.map((trainClass) => {
            const soldOut = trainClass.availableSeats <= 0;
            const selected = trainClass.code === selectedCode;
            return (
              <button
                key={trainClass.code}
                type="button"
                onClick={() => setSelectedCode(trainClass.code)}
                disabled={soldOut}
                aria-pressed={selected}
                className={cn(
                  "relative rounded-lg border px-3 py-2 text-left transition",
                  soldOut
                    ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400"
                    : selected
                      ? "border-rail bg-rail/5 shadow-[inset_0_0_0_1px_var(--color-rail)]"
                      : "border-slate-200 bg-white hover:border-rail/50 hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "block truncate text-[11px] font-medium",
                    soldOut ? "text-slate-400" : "text-slate-500",
                  )}
                >
                  {trainClass.name}
                </span>
                <span className="mt-1 flex items-baseline justify-between gap-1">
                  <span
                    className={cn(
                      "text-sm font-bold",
                      soldOut ? "text-slate-400" : "text-slate-900",
                    )}
                  >
                    {formatBdt(trainClass.fare)}
                  </span>
                  <span
                    className={cn(
                      "text-[10px] font-semibold",
                      soldOut
                        ? "text-slate-400"
                        : trainClass.availableSeats <= 5
                          ? "text-amber-600"
                          : "text-emerald-600",
                    )}
                  >
                    {soldOut ? "Sold out" : `${trainClass.availableSeats} left`}
                  </span>
                </span>
                {selected && !soldOut && (
                  <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-rail text-white">
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {isSoldOut || !tripHref ? (
          <span
            aria-disabled="true"
            className="flex w-full shrink-0 cursor-not-allowed items-center justify-center rounded-lg bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-400 lg:w-36"
          >
            Sold out
          </span>
        ) : (
          <Link
            href={tripHref}
            aria-label={`View trip details for ${train.trainName}, ${selectedClass?.name ?? ""}`}
            className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-rail px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail lg:w-36"
          >
            Book now <ArrowRight className="size-4" />
          </Link>
        )}
      </div>

      {limitedClass && !isSoldOut && (
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span>
            Only {limitedClass.availableSeats} {limitedClass.name}{" "}
            {limitedClass.availableSeats === 1 ? "seat" : "seats"} left in this
            train
          </span>
        </div>
      )}
    </article>
  );
}
