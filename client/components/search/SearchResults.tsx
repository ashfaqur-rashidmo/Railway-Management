"use client";

import { AlertTriangle, Search, SlidersHorizontal, TrainFront } from "lucide-react";
import { cn } from "@/lib/utils";
import { TrainResultCard } from "@/components/search/TrainResultCard";
import type { SearchTab, TrainResult } from "@/lib/train-search-types";

const TABS: { id: SearchTab; label: string }[] = [
  { id: "all", label: "All trains" },
  { id: "departures", label: "Departures" },
  { id: "fare", label: "Lowest fare" },
  { id: "limited", label: "Limited seats" },
  { id: "breakfast", label: "Breakfast" },
];

export type SearchResultsProps = {
  results: TrainResult[];
  totalTrains: number;
  loading: boolean;
  error: string | null;
  message: string | null;
  hasSearched: boolean;
  activeTab: SearchTab;
  onTabChange: (tab: SearchTab) => void;
  /** Travellers from the search, carried into each trip-details link. */
  passengers?: number;
  onSearchAgain: () => void;
  onOpenFilters: () => void;
  className?: string;
};

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="h-4 w-40 rounded bg-slate-200" />
        <div className="h-4 w-16 rounded bg-slate-100" />
      </div>
      <div className="mt-5 flex items-center justify-between gap-6">
        <div className="h-8 w-20 rounded bg-slate-200" />
        <div className="h-px flex-1 bg-slate-200" />
        <div className="h-8 w-20 rounded bg-slate-200" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-14 rounded-lg bg-slate-100" />
        ))}
      </div>
    </div>
  );
}

export function SearchResults({
  results,
  totalTrains,
  loading,
  error,
  message,
  hasSearched,
  activeTab,
  onTabChange,
  passengers = 1,
  onSearchAgain,
  onOpenFilters,
  className,
}: SearchResultsProps) {
  if (!hasSearched) return null;

  if (loading) {
    return (
      <section className={cn("space-y-4", className)} aria-busy="true">
        <div className="h-5 w-56 animate-pulse rounded bg-slate-200" />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </section>
    );
  }

  if (error) {
    return (
      <section className={className}>
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <AlertTriangle className="mx-auto mb-3 size-8 text-red-400" />
          <h3 className="font-heading text-base font-bold text-slate-900">
            Search failed
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={onSearchAgain}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
          >
            <Search className="size-4" />
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (results.length === 0) {
    return (
      <section className={className}>
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <TrainFront className="mx-auto mb-3 size-8 text-slate-400" />
          <h3 className="font-heading text-base font-bold text-slate-900">
            No trains found
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {message ??
              "No journeys match this route, date, and filter. Try another date or clear the filters."}
          </p>
          <button
            type="button"
            onClick={onSearchAgain}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
          >
            <Search className="size-4" />
            Search again
          </button>
        </div>
      </section>
    );
  }

  const seatsUnderFiveThousand = results.reduce(
    (sum, train) =>
      sum +
      train.classes
        .filter((trainClass) => trainClass.fare <= 5000)
        .reduce((classSum, trainClass) => classSum + trainClass.availableSeats, 0),
    0,
  );

  return (
    <section className={cn("min-w-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            {results.length} of {totalTrains} train
            {totalTrains === 1 ? "" : "s"}
          </h2>
          <span className="hidden text-slate-300 sm:inline">·</span>
          <p className="text-xs text-slate-500">
            {seatsUnderFiveThousand.toLocaleString("en-US")} seats under ৳5,000
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenFilters}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail lg:hidden"
        >
          <SlidersHorizontal className="size-3.5" />
          Filters
        </button>
      </div>

      <div className="mt-3 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-pressed={active}
              className={cn(
                "whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold transition",
                active
                  ? "border-rail text-rail"
                  : "border-transparent text-slate-500 hover:text-slate-800",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 space-y-3">
        {results.map((train) => (
          <TrainResultCard
            key={`${train.id}-${train.date}`}
            train={train}
            passengers={passengers}
          />
        ))}
      </div>

      <p className="mt-5 text-center text-[11px] text-slate-400">
        Seat counts are informational and are not a reservation. Fares are per
        passenger.
      </p>
    </section>
  );
}
